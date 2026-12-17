(() => {
  const root = document.getElementById("tool-directory");
  if (!root) return;
  const form = root.querySelector("form"),
    q = form.elements.q,
    group = form.elements.category;
  const norm = (v) =>
    v
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const cards = Array.from(root.querySelectorAll("article"), (node) => ({
    node,
    hasAI: /\bai\b/i.test(node.dataset.terms),
    terms: norm(
      node.textContent +
        " " +
        node.dataset.terms +
        " " +
        node.dataset.group +
        " " +
        node.querySelector("a").pathname,
    ),
  }));
  function update() {
    const tokens = norm(q.value).split(" ").filter(Boolean);
    let n = 0;
    for (const { node, terms, hasAI } of cards) {
      node.hidden = !!(
        (group.value && group.value !== node.dataset.group) ||
        !tokens.every((t) => (t === "ai" ? hasAI : terms.includes(t)))
      );
      if (!node.hidden) n++;
    }
    root.querySelector("[role=status]").textContent = n + " of " + cards.length + " tools";
    root.querySelector(".pzd-empty").hidden = n !== 0;
  }
  form.hidden = false;
  const params = new URLSearchParams(location.search);
  q.value = (params.get("q") || "").slice(0, 120);
  if (params.has("category")) group.value = params.get("category");
  if (group.selectedIndex < 0) group.selectedIndex = 0;
  form.oninput = update;
  form.onchange = update;
  form.onreset = () => requestAnimationFrame(update);
  form.onsubmit = (e) => {
    e.preventDefault();
    update();
  };
  update();
})();
