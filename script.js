document.addEventListener("DOMContentLoaded", () => {
  const navbar = document.querySelector(".navbar");
  if (navbar) window.addEventListener("scroll", () => {
    navbar.style.background = window.scrollY > 60 ? "rgba(7,11,20,.92)" : "rgba(7,11,20,.72)";
    navbar.style.backdropFilter = "blur(25px)";
    navbar.style.boxShadow = window.scrollY > 60 ? "0 12px 30px rgba(0,0,0,.35)" : "none";
  });

  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener("click", event => {
      const target = document.querySelector(anchor.getAttribute("href"));
      if (target) { event.preventDefault(); target.scrollIntoView({ behavior: "smooth" }); }
    });
  });

  const input = document.getElementById("ideaInput");
  const prompts = [
    "I want to start a bakery.", "Launch an AI healthcare startup.",
    "Create a fintech company.", "Build an EV charging network.",
    "Start an organic food brand.", "Create a travel planning AI."
  ];
  if (input) {
    let promptIndex = 0, charIndex = 0, deleting = false;
    const typePrompt = () => {
      if (document.activeElement === input || input.value) return;
      const phrase = prompts[promptIndex];
      input.placeholder = phrase.substring(0, charIndex);
      if (!deleting) {
        charIndex++;
        if (charIndex > phrase.length) { deleting = true; setTimeout(typePrompt, 1300); return; }
      } else {
        charIndex--;
        if (charIndex < 0) { deleting = false; promptIndex = (promptIndex + 1) % prompts.length; }
      }
      setTimeout(typePrompt, deleting ? 35 : 65);
    };
    typePrompt();
  }

  const generate = () => {
    const idea = input?.value.trim();
    if (!idea || idea.length < 10) {
      if (input) { input.focus(); input.setCustomValidity("Please enter at least 10 characters describing your startup idea."); input.reportValidity(); input.setCustomValidity(""); }
      return;
    }
    localStorage.setItem("agentx_pending_idea", idea);
    window.location.href = "loginPage.html";
  };
  document.getElementById("generateBtn")?.addEventListener("click", generate);
  document.getElementById("startBuildingBtn")?.addEventListener("click", generate);
  input?.addEventListener("keydown", event => { if (event.key === "Enter") generate(); });

  const reveals = document.querySelectorAll(".feature-card,.testimonial,.faq-item,.workflow-card");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.style.opacity = "1"; entry.target.style.transform = "translateY(0)"; observer.unobserve(entry.target); }
    }), { threshold: .15 });
    reveals.forEach(item => { item.style.opacity = "0"; item.style.transform = "translateY(24px)"; item.style.transition = ".6s"; observer.observe(item); });
  }
});
