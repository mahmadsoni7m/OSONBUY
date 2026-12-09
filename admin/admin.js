/* OSONBUY PRO — панели идоракунӣ.
   Бо GitHub API кор мекунад. Token танҳо дар тағйирёбандаи `token` (хотираи саҳифа) нигоҳ дошта мешавад. */
(() => {
  "use strict";
  const OWNER = "mahmadsoni7m", REPO = "OSONBUY", BRANCH = "main";
  const API = `https://api.github.com/repos/${OWNER}/${REPO}`;
  const MAX_IMAGES = 6, MAX_INPUT = 10 * 1024 * 1024, MAX_SIDE = 1500, TARGET_BYTES = 450 * 1024;

  let token = "";                // ҳеҷ гоҳ ба storage навишта намешавад
  let products = [];
  let wrapper = null;            // агар products.json объект бошад, шакли он нигоҳ дошта мешавад
  let editingId = null;
  let gallery = [];              // {kind:'old',path} | {kind:'new',blob,ext,preview,fileName,size}
  let busy = false;

  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const say = (id, msg, type = "") => { const el = $(id); el.textContent = msg; el.className = "status " + type; el.classList.remove("hidden"); };
  const setProgress = n => { $("progress").style.width = n + "%"; };
  const imgSrc = p => /^(https?:|data:|blob:)/.test(p) ? p : "../" + String(p).replace(/^\.?\//, "");
  const getImages = p => { const a = Array.isArray(p.images) ? p.images.filter(Boolean) : []; return a.length ? a : (p.image ? [p.image] : []); };

  /* ---------- GitHub API ---------- */
  function friendly(status, msg) {
    if (status === 401) return "Token нодуруст аст ё мӯҳлаташ гузаштааст.";
    if (status === 403) return "Иҷозат нест: token бояд Contents: Read and write дошта бошад (ё маҳдудияти GitHub расидааст).";
    if (status === 404) return "Repository ё products.json ёфт нашуд. Мутмаин шавед, ки token ба mahmadsoni7m/OSONBUY дастрасӣ дорад.";
    if (status === 409 || status === 422) return "Ихтилоф бо тағйироти нав дар GitHub. Рӯйхатро навсозӣ кунед ва аз нав кӯшиш намоед.";
    return msg || `Хатои GitHub (${status})`;
  }
  async function api(path, options = {}) {
    let r;
    try {
      r = await fetch(API + path, {
        ...options,
        headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json", ...(options.headers || {}) }
      });
    } catch { throw new Error("Пайвастшавӣ ба GitHub имконнопазир аст. Интернетро санҷед."); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(friendly(r.status, d.message)); e.status = r.status; throw e; }
    return d;
  }
  const bytesToBase64 = bytes => { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };
  const textToBase64 = t => bytesToBase64(new TextEncoder().encode(t));
  const base64ToText = b => { const bin = atob(b.replace(/\s/g, "")); const bytes = Uint8Array.from(bin, c => c.charCodeAt(0)); return new TextDecoder().decode(bytes); };

  async function fetchLive() {
    const f = await api("/contents/products.json?ref=" + BRANCH);
    const data = JSON.parse(base64ToText(f.content));
    if (Array.isArray(data)) return { list: data, wrapper: null };
    if (data && Array.isArray(data.products)) { const { products: _drop, ...rest } = data; return { list: data.products, wrapper: rest }; }
    throw new Error("products.json дорои сохтори нодуруст аст.");
  }

  /* Тағйиротро дар охирин нусхаи products.json татбиқ карда, як commit месозад */
  async function commit(files, message, mutate) {
    const live = await fetchLive();
    const next = mutate(live.list.map(p => ({ ...p })));
    const ref = await api("/git/ref/heads/" + BRANCH), parent = ref.object.sha;
    const base = await api("/git/commits/" + parent);
    const tree = [];
    for (let i = 0; i < files.length; i++) {
      setProgress(10 + Math.round(55 * (i + 1) / Math.max(1, files.length)));
      const b = await api("/git/blobs", { method: "POST", body: JSON.stringify({ content: files[i].content, encoding: "base64" }) });
      tree.push({ path: files[i].path, mode: "100644", type: "blob", sha: b.sha });
    }
    const out = live.wrapper ? { ...live.wrapper, products: next } : next;
    const jb = await api("/git/blobs", { method: "POST", body: JSON.stringify({ content: textToBase64(JSON.stringify(out, null, 2)), encoding: "base64" }) });
    tree.push({ path: "products.json", mode: "100644", type: "blob", sha: jb.sha });
    setProgress(75);
    const t = await api("/git/trees", { method: "POST", body: JSON.stringify({ base_tree: base.tree.sha, tree }) });
    const c = await api("/git/commits", { method: "POST", body: JSON.stringify({ message, tree: t.sha, parents: [parent] }) });
    await api("/git/refs/heads/" + BRANCH, { method: "PATCH", body: JSON.stringify({ sha: c.sha }) });
    setProgress(100);
    products = next; wrapper = live.wrapper;
  }

  async function loadProducts() {
    const live = await fetchLive();
    products = live.list; wrapper = live.wrapper;
    renderAll();
  }

  /* ---------- Фишурдани сурат ---------- */
  const toBlob = (canvas, type, q) => new Promise(res => canvas.toBlob(res, type, q));
  async function compress(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error(`${file.name}: формат қабул нест (танҳо JPG, PNG, WEBP).`);
    if (file.size > MAX_INPUT) throw new Error(`${file.name}: ҳаҷм аз 10 MB зиёд аст.`);
    let bmp;
    try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); }
    catch { try { bmp = await createImageBitmap(file); } catch { throw new Error(`${file.name}: сурат кушода нашуд.`); } }
    let best = null, side = MAX_SIDE;
    for (const q of [0.82, 0.72, 0.62, 0.5]) {
      const scale = Math.min(1, side / Math.max(bmp.width, bmp.height));
      const w = Math.max(1, Math.round(bmp.width * scale)), h = Math.max(1, Math.round(bmp.height * scale));
      const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext("2d"); ctx.drawImage(bmp, 0, 0, w, h);
      let blob = await toBlob(canvas, "image/webp", q);
      if (!blob || blob.type !== "image/webp") {       // браузер WEBP-ро дастгирӣ намекунад
        const c2 = document.createElement("canvas"); c2.width = w; c2.height = h;
        const x2 = c2.getContext("2d"); x2.fillStyle = "#fff"; x2.fillRect(0, 0, w, h); x2.drawImage(bmp, 0, 0, w, h);
        blob = await toBlob(c2, "image/jpeg", q);
      }
      if (!blob) throw new Error(`${file.name}: фишурдан нашуд.`);
      best = { blob, w, h };
      if (blob.size <= TARGET_BYTES) break;
      side = Math.round(side * 0.85);
    }
    bmp.close && bmp.close();
    return { kind: "new", blob: best.blob, ext: best.blob.type === "image/jpeg" ? "jpg" : "webp", size: best.blob.size, w: best.w, h: best.h, fileName: file.name, original: file.size, preview: URL.createObjectURL(best.blob) };
  }

  const slug = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 45) || "product";
  const newId = name => slug(name) + "-" + Date.now().toString().slice(-5);

  /* ---------- Галерея дар форма ---------- */
  function renderGallery() {
    const n = gallery.length;
    $("imgHint").textContent = n ? `${n} аз ${MAX_IMAGES} сурат. Сурати аввал — сурати асосӣ. Суратҳои хориҷшуда аз репозиторий нест намешаванд, танҳо аз маҳсулот гирифта мешаванд.` : `То ${MAX_IMAGES} сурат илова кунед.`;
    $("gallery").innerHTML = gallery.map((g, i) => `
      <div class="gitem ${i === 0 ? "cover" : ""}">
        <span class="gtag ${g.kind === "new" ? "new" : ""}">${i === 0 ? "Асосӣ" : (g.kind === "new" ? "Нав" : i + 1)}</span>
        <img src="${esc(g.kind === "new" ? g.preview : imgSrc(g.path))}" alt="">
        <small>${g.kind === "new" ? `${esc(g.fileName)}<br>${Math.round(g.size / 1024)} KB (аз ${Math.round(g.original / 1024)} KB)` : "Сурати мавҷуда"}</small>
        <div class="gbtns">${i ? `<button type="button" data-cover="${i}">Асосӣ</button>` : ""}<button type="button" class="del" data-rm="${i}">Хориҷ</button></div>
      </div>`).join("");
  }
  async function addFiles(files) {
    files = [...files]; if (!files.length) return;
    if (gallery.length + files.length > MAX_IMAGES) { say("saveStatus", `Ҳамагӣ на бештар аз ${MAX_IMAGES} сурат. Ҳоло ${gallery.length} адад аст.`, "err"); return; }
    try {
      for (let i = 0; i < files.length; i++) {
        say("saveStatus", `Фишурдани сурат ${i + 1} аз ${files.length}...`); setProgress(Math.round(100 * i / files.length));
        gallery.push(await compress(files[i]));
      }
      renderGallery(); setProgress(0);
      say("saveStatus", `${files.length} сурат омода шуд. Ҳаҷми онҳо кам карда шуд.`, "ok");
    } catch (e) { renderGallery(); setProgress(0); say("saveStatus", e.message, "err"); }
  }
  function dropNew(i) { const g = gallery[i]; if (g && g.kind === "new") URL.revokeObjectURL(g.preview); }

  /* ---------- Форма ---------- */
  function resetForm() {
    gallery.forEach((_, i) => dropNew(i));
    editingId = null; gallery = []; $("productForm").reset();
    $("likes").value = 0; $("views").value = 0; $("productId").readOnly = false;
    $("formTitle").textContent = "Иловаи маҳсулоти нав"; $("saveBtn").textContent = "Нашр кардани маҳсулот";
    $("imageInput").value = ""; setProgress(0); renderGallery();
  }
  function fillForm(p) {
    resetForm(); editingId = String(p.id);
    $("name").value = p.name || ""; $("category").value = p.category || "";
    $("price").value = p.price ?? ""; $("oldPrice").value = p.oldPrice ?? "";
    $("likes").value = Number(p.likes || 0); $("views").value = Number(p.views || 0);
    $("description").value = p.description || ""; $("available").value = String(p.available !== false);
    $("featured").checked = p.featured === true;
    $("productId").value = p.id; $("productId").readOnly = true;      // ID-и мавҷуда тағйир дода намешавад
    gallery = getImages(p).map(path => ({ kind: "old", path }));
    $("formTitle").textContent = "Таҳрири маҳсулот"; $("saveBtn").textContent = "Сабт кардани тағйирот";
    renderGallery(); say("saveStatus", "Тағйирот ворид кунед ва «Сабт кардани тағйирот»-ро пахш кунед.");
    $("productForm").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function onSubmit(e) {
    e.preventDefault(); if (busy || !token) return;
    const name = $("name").value.trim();
    let category = $("category").value.trim();
    const known = products.find(p => String(p.category || "").toLowerCase() === category.toLowerCase());
    if (known) category = known.category;          // «Соатҳо» ва «соатҳо» як категория ҳисоб мешаванд
    const price = Number($("price").value), oldRaw = $("oldPrice").value;
    const oldPrice = oldRaw === "" ? null : Number(oldRaw);
    if (!name || !category) return say("saveStatus", "Ном ва категорияро ворид кунед.", "err");
    if (!Number.isFinite(price) || price < 0 || $("price").value === "") return say("saveStatus", "Нархи дурустро ворид кунед.", "err");
    if (oldPrice !== null && (!Number.isFinite(oldPrice) || oldPrice < 0)) return say("saveStatus", "Нархи пешина нодуруст аст.", "err");
    if (!gallery.length) return say("saveStatus", "Ақаллан як сурат илова кунед.", "err");

    const entered = $("productId").value.trim();
    const id = editingId ? editingId : (entered ? slug(entered) : newId(name));
    const stamp = Date.now();
    const paths = gallery.map((g, i) => g.kind === "old" ? g.path : `assets/products/${id}-${stamp}-${i + 1}.${g.ext}`);
    const fields = {
      id, name, category, price, oldPrice,
      likes: Math.max(0, Math.floor(Number($("likes").value) || 0)),
      views: Math.max(0, Math.floor(Number($("views").value) || 0)),
      description: $("description").value.trim(),
      available: $("available").value === "true",
      featured: $("featured").checked,
      image: paths[0], images: paths
    };
    busy = true; $("saveBtn").disabled = true; setProgress(3);
    try {
      say("saveStatus", "Омода кардани файлҳо...");
      const files = [];
      for (let i = 0; i < gallery.length; i++) {
        if (gallery[i].kind !== "new") continue;
        files.push({ path: paths[i], content: bytesToBase64(new Uint8Array(await gallery[i].blob.arrayBuffer())) });
      }
      say("saveStatus", `Боркунӣ ба GitHub (${files.length} сурат)...`);
      await commit(files, `${editingId ? "Update" : "Add"} product: ${name}`, list => {
        const idx = list.findIndex(p => String(p.id) === String(id));
        if (editingId) { if (idx < 0) throw new Error("Ин маҳсулот дар GitHub ёфт нашуд (шояд нест шудааст)."); list[idx] = { ...list[idx], ...fields }; }
        else { if (idx >= 0) throw new Error("Ин ID аллакай вуҷуд дорад. ID-и дигар интихоб кунед."); list.unshift(fields); }
        return list;
      });
      say("saveStatus", "Нашр шуд! GitHub Pages одатан пас аз 1–2 дақиқа нав мешавад.", "ok");
      resetForm(); renderAll();
    } catch (err) {
      say("saveStatus", "Нашр нашуд: " + err.message, "err"); setProgress(0);
    } finally { busy = false; $("saveBtn").disabled = false; }
  }

  /* ---------- Рӯйхат ва категорияҳо ---------- */
  const catCounts = () => { const m = new Map(); products.forEach(p => { const c = p.category || "—"; m.set(c, (m.get(c) || 0) + 1); }); return m; };

  function renderAll() {
    const cats = catCounts();
    $("statCount").textContent = products.length; $("statCats").textContent = cats.size;
    $("statOff").textContent = products.filter(p => p.available === false).length;
    $("catList").innerHTML = [...cats.keys()].map(c => `<option value="${esc(c)}">`).join("");
    const sel = $("filterCat"), keep = sel.value;
    sel.innerHTML = `<option value="">Ҳамаи категорияҳо</option>` + [...cats.keys()].map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
    sel.value = cats.has(keep) ? keep : "";
    renderList(); renderCats(cats);
  }
  function renderList() {
    const q = $("filter").value.trim().toLowerCase(), cat = $("filterCat").value, av = $("filterAvail").value;
    const list = products.filter(p =>
      [p.name, p.category, p.id].join(" ").toLowerCase().includes(q) &&
      (!cat || p.category === cat) && (!av || (av === "yes") === (p.available !== false)));
    $("plist").innerHTML = list.map(p => {
      const imgs = getImages(p);
      return `<article class="pcard">
        <img src="${esc(imgSrc(imgs[0] || ""))}" alt="" loading="lazy">
        <h3>${esc(p.name || "Беном")}</h3>
        <p>${esc(p.category || "")} · ${esc(p.id)}</p>
        <p><span class="pr">${esc(String(p.price ?? ""))} сомонӣ</span>${p.oldPrice ? ` <s>${esc(String(p.oldPrice))}</s>` : ""}</p>
        <div class="row"><span class="tagx ${p.available === false ? "off" : ""}">${p.available === false ? "Дастрас нест" : "Дар фурӯш"}</span>${p.featured ? `<span class="tagx">Интихобшуда</span>` : ""}<span class="tagx">${imgs.length} сурат</span></div>
        <p>Лайк: ${Number(p.likes || 0)} · Тамошо: ${Number(p.views || 0)}</p>
        <div class="actions"><button class="btn btn-line sm" data-edit="${esc(p.id)}">Таҳрир</button><a class="btn btn-line sm" target="_blank" rel="noopener" href="../product.html?id=${encodeURIComponent(p.id)}">Дидан</a><button class="btn btn-danger sm" data-del="${esc(p.id)}">Нест кардан</button></div>
      </article>`;
    }).join("") || `<div class="hint">Маҳсулот ёфт нашуд.</div>`;
  }
  function renderCats(cats) {
    $("catManager").innerHTML = [...cats].map(([c, n]) => `
      <div class="crow" data-cat="${esc(c)}"><b>${esc(c)}</b><input value="${esc(c)}" maxlength="60" aria-label="Номи нав барои ${esc(c)}"><span>${n} маҳсулот</span><button class="btn btn-line sm" data-rename>Иваз кардан</button></div>`).join("")
      || `<div class="hint">Категория нест.</div>`;
  }

  /* ---------- Рӯйдодҳо (як маротиба баста мешаванд) ---------- */
  $("connectForm").addEventListener("submit", async e => {
    e.preventDefault();
    const t = $("tokenInput").value.trim();
    if (!t) return say("connectStatus", "Token-ро ворид кунед.", "err");
    token = t; $("connectBtn").disabled = true; say("connectStatus", "Пайваст шуда истодааст...");
    try {
      await loadProducts();
      $("tokenInput").value = "";
      $("connectPanel").classList.add("hidden"); $("manager").classList.remove("hidden");
      resetForm();
    } catch (err) { token = ""; say("connectStatus", "Хато: " + err.message, "err"); }
    finally { $("connectBtn").disabled = false; }
  });
  $("disconnectBtn").addEventListener("click", () => {
    token = ""; products = []; resetForm(); $("manager").classList.add("hidden"); $("connectPanel").classList.remove("hidden");
    say("connectStatus", "Аз GitHub ҷудо шуд. Token аз хотира нест карда шуд.");
  });
  $("reloadBtn").addEventListener("click", async () => { try { await loadProducts(); say("saveStatus", "Рӯйхат навсозӣ шуд.", "ok"); } catch (err) { say("saveStatus", err.message, "err"); } });
  $("productForm").addEventListener("submit", onSubmit);
  $("resetBtn").addEventListener("click", () => { resetForm(); say("saveStatus", "Форма тоза шуд."); });
  $("imageInput").addEventListener("change", async e => { const f = [...e.target.files]; e.target.value = ""; await addFiles(f); });
  const drop = $("drop");
  drop.addEventListener("dragover", e => { e.preventDefault(); drop.classList.add("over"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("over"));
  drop.addEventListener("drop", e => { e.preventDefault(); drop.classList.remove("over"); addFiles(e.dataTransfer.files); });
  $("gallery").addEventListener("click", e => {
    const c = e.target.closest("[data-cover]"), r = e.target.closest("[data-rm]");
    if (c) { const i = Number(c.dataset.cover); const [g] = gallery.splice(i, 1); gallery.unshift(g); renderGallery(); }
    if (r) { const i = Number(r.dataset.rm); dropNew(i); gallery.splice(i, 1); renderGallery(); }
  });
  ["filter", "filterCat", "filterAvail"].forEach(id => $(id).addEventListener("input", renderList));

  $("plist").addEventListener("click", async e => {
    const ed = e.target.closest("[data-edit]"), del = e.target.closest("[data-del]");
    if (ed) { const p = products.find(x => String(x.id) === ed.dataset.edit); if (p) fillForm(p); }
    if (del && !busy) {
      const id = del.dataset.del, p = products.find(x => String(x.id) === id);
      if (!confirm(`«${p ? p.name : id}» аз вебсайт нест карда шавад?\n(Файлҳои суратҳо дар репозиторий мемонанд.)`)) return;
      busy = true; setProgress(5); say("saveStatus", "Нест кардани маҳсулот...");
      try {
        await commit([], "Delete product " + id, list => list.filter(x => String(x.id) !== id));
        if (editingId === id) resetForm();
        renderAll(); say("saveStatus", "Маҳсулот аз рӯйхат нест шуд.", "ok");
      } catch (err) { say("saveStatus", "Хато: " + err.message, "err"); try { await loadProducts(); } catch (_) { /* ignore */ } }
      finally { busy = false; setProgress(0); }
    }
  });

  $("catManager").addEventListener("click", async e => {
    const btn = e.target.closest("[data-rename]"); if (!btn || busy) return;
    const row = btn.closest("[data-cat]"), from = row.dataset.cat, to = row.querySelector("input").value.trim();
    if (!to) return say("catStatus", "Номи нави категорияро ворид кунед.", "err");
    if (to === from) return say("catStatus", "Ном тағйир наёфтааст.");
    busy = true; btn.disabled = true; setProgress(5); say("catStatus", "Навсозии категория...");
    try {
      await commit([], `Rename category: ${from} -> ${to}`, list => list.map(p => p.category === from ? { ...p, category: to } : p));
      renderAll(); say("catStatus", `Категория «${to}» шуд.`, "ok");
    } catch (err) { say("catStatus", "Хато: " + err.message, "err"); }
    finally { busy = false; setProgress(0); btn.disabled = false; }
  });

  resetForm();
})();
