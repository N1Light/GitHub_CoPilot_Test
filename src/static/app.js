document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  function renderParticipants(section, activityName, participants) {
    section.replaceChildren();

    const participantsHeading = document.createElement("h5");
    participantsHeading.textContent = `Participants (${participants.length})`;
    section.appendChild(participantsHeading);

    if (participants.length === 0) {
      const emptyMessage = document.createElement("p");
      emptyMessage.className = "participants-empty";
      emptyMessage.textContent = "No participants yet";
      section.appendChild(emptyMessage);
      return;
    }

    const participantsList = document.createElement("ul");
    participantsList.className = "participants-list";

    participants.forEach((participant) => {
      const participantItem = document.createElement("li");
      participantItem.dataset.email = participant;

      const participantEmail = document.createElement("span");
      participantEmail.textContent = participant;
      participantItem.appendChild(participantEmail);

      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.className = "participant-remove";
      removeButton.dataset.activity = activityName;
      removeButton.dataset.email = participant;
      removeButton.setAttribute("aria-label", `Unregister ${participant}`);
      removeButton.title = `Unregister ${participant}`;
      removeButton.innerHTML = `
        <svg class="participant-remove-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3" />
        </svg>
      `;
      participantItem.appendChild(removeButton);
      participantsList.appendChild(participantItem);
    });

    section.appendChild(participantsList);
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";
      while (activitySelect.options.length > 1) {
        activitySelect.remove(1);
      }

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p class="activity-availability"><strong>Availability:</strong> <span>${spotsLeft} spots left</span></p>
        `;
        activityCard.dataset.maxParticipants = details.max_participants;

        const participantsSection = document.createElement("div");
        participantsSection.className = "participants-section";
        renderParticipants(participantsSection, name, details.participants);
        activityCard.appendChild(participantsSection);
        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  activitiesList.addEventListener("click", async (event) => {
    const removeButton = event.target.closest(".participant-remove");
    if (!removeButton || !activitiesList.contains(removeButton)) {
      return;
    }

    const { activity, email } = removeButton.dataset;
    const activityCard = removeButton.closest(".activity-card");
    removeButton.disabled = true;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        { method: "DELETE" }
      );
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Unable to unregister participant");
      }

      const participantsSection = activityCard.querySelector(".participants-section");
      const remainingParticipants = Array.from(
        participantsSection.querySelectorAll("li")
      )
        .map((item) => item.dataset.email)
        .filter((participant) => participant !== email);

      renderParticipants(participantsSection, activity, remainingParticipants);

      const spotsLeft = Number(activityCard.dataset.maxParticipants) - remainingParticipants.length;
      activityCard.querySelector(".activity-availability span").textContent =
        `${spotsLeft} spots left`;

      messageDiv.textContent = result.message;
      messageDiv.className = "success";
      messageDiv.classList.remove("hidden");
    } catch (error) {
      messageDiv.textContent = error.message || "Failed to unregister participant. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error unregistering participant:", error);
    } finally {
      removeButton.disabled = false;
    }
  });

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();
        await fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
