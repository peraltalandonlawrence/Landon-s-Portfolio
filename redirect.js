/* experience.html, organizations.html, projects.html, skills.html and certificates.html
   are kept so old links still work: each one opens its section of index.html.
   certificates.html?book=cybersecurity (or #cybersecurity) opens that book. */
(() => {
  const page = location.pathname.split("/").pop().replace(".html", "") || "index";
  const book = new URLSearchParams(location.search).get("book") || (page === "certificates" ? location.hash.slice(1) : "");
  const query = page === "certificates" && book ? `?book=${encodeURIComponent(book)}` : "";
  location.replace(`index.html${query}#${page}`);
})();
