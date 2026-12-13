/* naturekonnect — loads content from /content/*.json and renders each page */
(function () {
  const page = document.body.dataset.page;

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const fmtDate = (d) => {
    const t = new Date(d);
    return isNaN(t) ? "" : t.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  };
  const byDateDesc = (a, b) => String(b.date || "").localeCompare(String(a.date || ""));
  const src = (p) => (/^https?:/.test(p || "") ? p : String(p || "").replace(/^(\.?\/)+/, ""));

  async function load(name) {
    try {
      const r = await fetch("content/" + name + ".json", { cache: "no-cache" });
      if (!r.ok) throw new Error(r.status);
      return await r.json();
    } catch (e) {
      console.warn("Could not load " + name, e);
      return {};
    }
  }

  /* very small markdown: headings, bold, italic, links, quotes, lists, paragraphs */
  function md(text) {
    const inline = (s) =>
      esc(s)
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1<em>$2</em>")
        .replace(/\[(.+?)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" rel="noopener">$1</a>');
    return String(text || "")
      .split(/\n{2,}/)
      .map((block) => {
        const b = block.trim();
        if (!b) return "";
        const im = b.match(/^!\[(.*?)\]\((\S+?)(?:\s+"(.*)")?\)$/);
        if (im) return '<figure class="figure"><img src="' + esc(src(im[2])) + '" alt="' + esc(im[1]) + '" loading="lazy">' + (im[3] ? "<figcaption>" + inline(im[3]) + "</figcaption>" : "") + "</figure>";
        if (/^###\s/.test(b)) return "<h3>" + inline(b.replace(/^###\s/, "")) + "</h3>";
        if (/^##?\s/.test(b)) return "<h2>" + inline(b.replace(/^##?\s/, "")) + "</h2>";
        if (/^>\s?/.test(b)) return "<blockquote>" + inline(b.replace(/^>\s?/gm, "")) + "</blockquote>";
        if (/^[-*]\s/.test(b)) return "<ul>" + b.split("\n").map((l) => "<li>" + inline(l.replace(/^[-*]\s/, "")) + "</li>").join("") + "</ul>";
        return "<p>" + inline(b).replace(/\n/g, "<br>") + "</p>";
      })
      .join("");
  }

  function chrome(about) {
    const over = false;
    const links = [["index.html", "Home", "home"], ["gallery.html", "Gallery", "gallery"], ["skies.html", "Skies", "skies"], ["stories.html", "Stories", "stories"], ["about.html", "About", "about"]];
    const header =
      '<a class="skip" href="#main">Skip to content</a>' +
      '<header class="site-header' + (over ? " over" : "") + '">' +
      '<a class="brand" href="index.html">nature<span>konnect</span></a>' +
      '<nav class="site-nav" aria-label="Main">' +
      links.map((l) => '<a href="' + l[0] + '"' + (l[2] === page ? ' aria-current="page"' : "") + ">" + l[1] + "</a>").join("") +
      "</nav></header>";
    document.body.insertAdjacentHTML("afterbegin", header);
    const ig = about.instagram_url || "https://instagram.com/naturekonnect";
    document.body.insertAdjacentHTML(
      "beforeend",
      '<footer class="site-footer"><p>' + esc(about.tagline || "Bringing nature to your screens") + '</p><p>Follow along on <a href="' + esc(ig) + '" rel="noopener">Instagram</a></p><p><small>&copy; ' + new Date().getFullYear() + " naturekonnect</small></p></footer>"
    );
  }

  /* gallery + lightbox */
  function photoHTML(p, i) {
    return '<figure class="photo"><button type="button" data-i="' + i + '" aria-label="Open photo: ' + esc(p.title || "untitled") + '">' +
      '<img src="' + esc(src(p.image)) + '" alt="' + esc(p.alt || p.title || "") + '" loading="lazy"></button>' +
      (p.title ? "<figcaption>" + esc(p.title) + "</figcaption>" : "") + "</figure>";
  }

  function lightbox(photos, container) {
    const dlg = document.createElement("dialog");
    dlg.className = "lightbox";
    dlg.setAttribute("aria-label", "Photo viewer");
    dlg.innerHTML = '<div class="lb"><button class="x" aria-label="Close">&times;</button><button class="prev" aria-label="Previous photo">&#8249;</button><button class="next" aria-label="Next photo">&#8250;</button><div class="lb-img"><img alt=""></div><div class="lb-cap"></div></div>';
    document.body.appendChild(dlg);
    let cur = 0;
    const show = (i) => {
      cur = (i + photos.length) % photos.length;
      const p = photos[cur];
      const img = dlg.querySelector("img");
      img.src = src(p.image);
      img.alt = p.alt || p.title || "";
      dlg.querySelector(".lb-cap").innerHTML = (p.title ? "<strong>" + esc(p.title) + "</strong>" : "") + (p.caption ? "<span>" + esc(p.caption) + "</span>" : "");
    };
    container.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-i]");
      if (!b) return;
      show(+b.dataset.i);
      dlg.showModal();
    });
    dlg.querySelector(".x").onclick = () => dlg.close();
    dlg.querySelector(".prev").onclick = () => show(cur - 1);
    dlg.querySelector(".next").onclick = () => show(cur + 1);
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") show(cur - 1);
      if (e.key === "ArrowRight") show(cur + 1);
    });
  }

  const readMins = (s) => Math.max(1, Math.round(String(s.body || "").split("### Photo credits")[0].replace(/!\[[^\n]*/g, "").split(/\s+/).length / 200));
  const meta = (s) => (s.tag ? '<span class="tag">' + esc(s.tag) + "</span>" : "") + "<small>" + esc(fmtDate(s.date)) + " &middot; " + readMins(s) + " min read</small>";
  const catHTML = (name, note, href, image) => (image ? '<a class="cat" href="' + href + '"><img src="' + esc(src(image)) + '" alt=""><span><strong>' + name + "</strong><em>" + note + "</em></span></a>" : "");

  function storyCard(s) {
    return '<a class="story-card" href="stories.html#' + slug(s.title) + '">' +
      (s.cover ? '<div class="cover"><img src="' + esc(src(s.cover)) + '" alt="" loading="lazy"></div>' : "") +
      '<div class="meta">' + meta(s) + "</div><h3>" + esc(s.title) + "</h3>" +
      (s.summary ? "<p>" + esc(s.summary) + "</p>" : "") + "</a>";
  }

  async function init() {
    const [gal, sto, about, sk] = await Promise.all([load("gallery"), load("stories"), load("about"), load("skies")]);
    const photos = (gal.photos || []).slice().sort(byDateDesc);
    const stories = (sto.stories || []).slice().sort(byDateDesc);
    const skies = (sk.photos || []).slice().sort(byDateDesc);
    chrome(about);
    const main = document.getElementById("main");

    if (page === "home") {
      const hero = about.hero || (photos[0] && photos[0].image);
      const first = (c) => { const p = photos.find((x) => x.category === c); return p && p.image; };
      main.innerHTML =
        '<section class="hero">' + (hero ? '<img src="' + esc(src(hero)) + '" alt="">' : "") +
        '<div class="hero-copy wrap"><p class="kicker">naturekonnect</p><h1>Bringing nature to your <span>screens</span></h1>' +
        '<a class="btn" href="gallery.html">See the gallery</a><a class="btn ghost" href="stories.html">Read the stories</a></div></section>' +
        '<nav class="cats wrap" aria-label="Categories">' +
        catHTML("Flowers", "Blooms up close", "gallery.html#flowers", first("Flowers")) +
        catHTML("Butterflies", "Small visitors", "gallery.html#butterflies", first("Butterflies")) +
        catHTML("Skies", "Clouds and colour", "skies.html", skies[0] && skies[0].image) +
        catHTML("Stories", "Short reads", "stories.html", stories[0] && stories[0].cover) +
        "</nav>" +
        '<section class="block"><div class="wrap"><div class="block-head"><h2>Latest photos</h2><a href="gallery.html">View all photos</a></div>' +
        (photos.length ? '<div class="masonry" id="latest">' + photos.slice(0, 6).map(photoHTML).join("") + "</div>" : '<p class="empty">No photos yet. Add your first one in the admin page.</p>') +
        "</div></section>" +
        (skies.length ? '<section class="block" style="padding-top:0"><div class="wrap"><div class="block-head"><h2>Skies</h2><a href="skies.html">See all skies</a></div><div class="masonry" id="home-skies">' + skies.slice(0, 3).map(photoHTML).join("") + "</div></div></section>" : "") +
        '<section class="block" style="padding-top:0"><div class="wrap"><div class="block-head"><h2>Stories</h2><a href="stories.html">Read all stories</a></div>' +
        (stories.length ? '<div class="story-grid">' + stories.slice(0, 3).map(storyCard).join("") + "</div>" : '<p class="empty">No stories yet.</p>') +
        "</div></section>" +
        '<section class="block about-teaser"><div class="wrap"><h2>Hi, I\'m ' + esc(about.name || "Callifae") + "</h2>" +
        '<div class="body" style="margin-top:16px">' + md((about.bio || "").split(/\n{2,}/)[0]) + '<a class="btn" href="about.html">More about me</a></div></div></section>';
      const latest = document.getElementById("latest");
      if (latest) lightbox(photos.slice(0, 6), latest);
      const hs = document.getElementById("home-skies");
      if (hs) lightbox(skies.slice(0, 3), hs);
    }

    if (page === "gallery") {
      const cats = [...new Set(photos.map((p) => p.category).filter(Boolean))];
      main.innerHTML = '<div class="wrap"><div class="page-title"><h1>Gallery</h1><p>Moments from outside. Tap any photo to see it larger.</p></div>' +
        '<nav class="chips" aria-label="Filter photos"></nav><div class="masonry" id="all"></div><div style="height:72px"></div></div>';
      const all = document.getElementById("all");
      const shown = [];
      const render = () => {
        const cur = cats.find((c) => slug(c) === location.hash.slice(1));
        shown.splice(0, shown.length, ...photos.filter((p) => !cur || p.category === cur));
        main.querySelector(".chips").innerHTML = ["All", ...cats].map((c) => '<a href="#' + (c === "All" ? "all" : slug(c)) + '"' + ((cur || "All") === c ? ' aria-current="true"' : "") + ">" + esc(c) + "</a>").join("");
        all.innerHTML = shown.length ? shown.map(photoHTML).join("") : '<p class="empty">No photos yet.</p>';
      };
      window.addEventListener("hashchange", render);
      render();
      lightbox(shown, all);
    }

    if (page === "skies") {
      main.innerHTML = '<div class="wrap"><div class="page-title"><h1>Skies</h1><p>Clouds, colour and whatever passes overhead. Tap any photo to see it larger.</p></div>' +
        (skies.length ? '<div class="masonry" id="all-skies" style="margin-top:28px">' + skies.map(photoHTML).join("") + "</div>" : '<p class="empty">No sky photos yet.</p>') +
        '<div style="height:72px"></div></div>';
      const el = document.getElementById("all-skies");
      if (el) lightbox(skies, el);
    }

    if (page === "stories") {
      const render = () => {
        const id = location.hash.slice(1);
        const s = id && stories.find((x) => slug(x.title) === id);
        if (s) {
          document.title = s.title + " | naturekonnect";
          main.innerHTML = '<div class="wrap"><article class="article"><p style="margin-top:32px"><a class="back" href="stories.html">&larr; All stories</a></p>' +
            '<div class="meta">' + meta(s) + "</div><h1>" + esc(s.title) + "</h1>" +
            (s.cover && !/^\s*!\[/.test(s.body || "") ? '<div class="cover"><img src="' + esc(src(s.cover)) + '" alt=""></div>' : "") + md(s.body) + "</article></div>";
          window.scrollTo(0, 0);
        } else {
          document.title = "Stories | naturekonnect";
          main.innerHTML = '<div class="wrap"><div class="page-title"><h1>Stories</h1><p>Short reads about nature, slowing down and the small things worth noticing.</p></div>' +
            (stories.length ? '<div class="story-grid" style="margin-top:32px">' + stories.map(storyCard).join("") + "</div>" : '<p class="empty">No stories yet.</p>') +
            '<div style="height:72px"></div></div>';
        }
      };
      window.addEventListener("hashchange", render);
      render();
    }

    if (page === "about") {
      const links = about.instagram_url ? '<p><a class="btn" href="' + esc(about.instagram_url) + '" rel="noopener">Follow on Instagram</a></p>' : "";
      main.innerHTML = '<div class="wrap"><div class="page-title"><h1>About</h1></div><div class="about" style="margin-top:28px;padding-bottom:72px">' +
        (about.portrait ? '<div class="portrait"><img src="' + esc(src(about.portrait)) + '" alt="Portrait of ' + esc(about.name || "the photographer") + '"></div>' : "") +
        '<div class="body"><h2 style="margin-bottom:18px">' + esc(about.name || "Hi there") + "</h2>" + md(about.bio) + links + "</div></div></div>";
    }
  }

  init();
})();
