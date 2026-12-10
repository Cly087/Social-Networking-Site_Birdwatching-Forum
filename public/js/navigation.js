const pages = ["browse", "following", "create-post"];
const authPages = ["login", "register"];

const defaultPage = "browse";
const sidebarLinks = document.querySelectorAll(".sidebar a");
let lastPage = defaultPage;

function showPage() {
    let current = location.hash.slice(1);
    const isAuth = authPages.includes(current);

    if (!isAuth) {
        if (!pages.includes(current)) current = defaultPage;
        lastPage = current;
    }

    // Page content: auth dialogs leave the last real page showing
    for (const id of pages) {
        document.getElementById(id).classList.toggle("hidden", id !== lastPage);
    }

    // Dialogs: open the matching one, close the rest
    for (const id of authPages) {
        const dialog = document.getElementById(id);
        const shouldOpen = id === current;
        if (shouldOpen && !dialog.open) dialog.showModal();
        if (!shouldOpen && dialog.open) dialog.close();
    }

    for (const link of sidebarLinks) {
        const isCurrent = link.getAttribute("href") === "#" + lastPage;
        link.classList.toggle("active", isCurrent);
    }
}

for (const id of authPages) {
    const dialog = document.getElementById(id);

    dialog.addEventListener("close", () => {
        if (location.hash === "#" + id) location.hash = "#" + lastPage;
    });

    dialog.addEventListener("click", (e) => {
        if (e.target === dialog) dialog.close();
    });
}

// Run whenever the hash changes
window.addEventListener("hashchange", showPage);

// Run once on page load
showPage();