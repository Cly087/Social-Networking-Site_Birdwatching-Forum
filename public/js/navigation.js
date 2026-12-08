//  NAVIGATION
//  Shows one "page" (section) at a time based on the URL hash.
//  Example: clicking <a href="#login"> changes the URL to
//  index.html#login, and this script reacts to that change.

const pages = ["browse", "following", "create-post", "login", "register"];

const defaultPage = "browse";
const authPages = ["login", "register"];

const sidebar = document.querySelector(".sidebar");
const footer = document.querySelector(".site-footer");
const sidebarLinks = document.querySelectorAll(".sidebar a");

function showPage() {
    // removes the "#" from ids
    let currentPage = location.hash.slice(1);

    // If the hash isn't one of our pages, fall back to the default
    if (!pages.includes(currentPage)) {
        currentPage = defaultPage;
    }

    // Show the current section, hide all the others
    for (const id of pages) {
        const section = document.getElementById(id);
        // toggle(className, true)  -> adds the class
        // toggle(className, false) -> removes the class
        section.classList.toggle("hidden", id !== currentPage);
    }

    // Login/Register
    // Hide the sidebar; show the footer
    const isAuthPage = authPages.includes(currentPage);
    sidebar.classList.toggle("hidden", isAuthPage);
    footer.classList.toggle("hidden", !isAuthPage);

    // Highlight the sidebar link that matches the current page
    for (const link of sidebarLinks) {
        // link.getAttribute("href") is e.g. "#browse"
        const isCurrent = link.getAttribute("href") === "#" + currentPage;
        link.classList.toggle("active", isCurrent);
    }
}

// Run whenever the hash changes
window.addEventListener("hashchange", showPage);

// Run once on page load
showPage();