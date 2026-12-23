// Mobile navigation menu
const menuButton = document.querySelector(".nav-toggle");
const menu = document.querySelector("#main-nav");

if (menuButton && menu) {
  // lets the CSS know it is safe to hide the menu on small screens
  document.documentElement.classList.add("js");

  function setMenu(isOpen) {
    menu.classList.toggle("open", isOpen);
    menuButton.setAttribute("aria-expanded", isOpen);
  }

  menuButton.addEventListener("click", function () {
    setMenu(!menu.classList.contains("open"));
  });

  // close the menu with the Escape key
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && menu.classList.contains("open")) {
      setMenu(false);
      menuButton.focus();
    }
  });
}
