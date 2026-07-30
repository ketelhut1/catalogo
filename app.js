(function () {
  const API_BASE = "../api/index.php";
  const CATEGORY_LABELS = {
    cao: "Cães",
    gato: "Gatos",
    veterinario: "Veterinário",
    medicamento: "Medicamentos",
    higiene: "Higiene",
    petisco: "Petiscos",
    acessorio: "Acessórios",
    outro: "Outros",
  };

  const searchEl = document.getElementById("search");
  const categoryEl = document.getElementById("categoryFilter");
  const gridEl = document.getElementById("productGrid");
  const countEl = document.getElementById("productCount");
  const badgeEl = document.getElementById("onlineBadge");
  const cacheHintEl = document.getElementById("cacheHint");
  const editModeBtn = document.getElementById("editModeBtn");
  const addProductBtn = document.getElementById("addProductBtn");
  const dialogEl = document.getElementById("productDialog");
  const dialogImageEl = document.getElementById("dialogImage");
  const dialogTitleEl = document.getElementById("dialogTitle");
  const dialogCodeEl = document.getElementById("dialogCode");
  const dialogPriceEl = document.getElementById("dialogPrice");
  const dialogCategoryEl = document.getElementById("dialogCategory");
  const editPanelEl = document.getElementById("editPanel");
  const editCodigoWrapEl = document.getElementById("editCodigoWrap");
  const editCodigoEl = document.getElementById("editCodigo");
  const editDescricaoEl = document.getElementById("editDescricao");
  const editPrecoEl = document.getElementById("editPreco");
  const editCategoriaEl = document.getElementById("editCategoria");
  const editFeedbackEl = document.getElementById("editFeedback");
  const cameraInputEl = document.getElementById("cameraInput");
  const photoDropZoneEl = document.getElementById("photoDropZone");
  const saveProductBtn = document.getElementById("saveProductBtn");
  const deleteProductBtn = document.getElementById("deleteProductBtn");
  const whatsappBtn = document.getElementById("whatsappBtn");
  const closeDialogBtn = document.getElementById("closeDialogBtn");
  const loginDialogEl = document.getElementById("loginDialog");
  const loginFormEl = document.getElementById("loginForm");
  const loginEmailEl = document.getElementById("loginEmail");
  const loginPasswordEl = document.getElementById("loginPassword");
  const loginFeedbackEl = document.getElementById("loginFeedback");
  const loginCancelBtn = document.getElementById("loginCancelBtn");

  let products = [];
  let currentProduct = null;
  let pendingImageDataUrl = null;
  let isAdmin = false;
  let storeWhatsapp = "551837434704"; // fallback: (18) 3743-4704

  function apiUrl(endpoint) {
    return `${API_BASE}?endpoint=${encodeURIComponent(endpoint)}`;
  }

  function normalize(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  function formatMoney(value) {
    if (value == null || Number.isNaN(Number(value))) return "Consulte";
    return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function parseMoney(value) {
    const text = String(value || "").trim().replace(/[R$\s]/g, "");
    if (!text) return 0;
    if (text.includes(",")) {
      return Number(text.replace(/\./g, "").replace(",", ".")) || 0;
    }
    return Number(text) || 0;
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function absoluteUrl(path) {
    if (!path) return "";
    if (/^https?:\/\//i.test(path)) return path;
    return new URL(path, window.location.href).href;
  }

  function updateOnlineBadge() {
    const online = navigator.onLine;
    badgeEl.textContent = online ? "Online" : "Offline";
    badgeEl.classList.toggle("offline", !online);
    badgeEl.classList.toggle("online", online);
  }

  function updateEditModeButton() {
    editModeBtn.textContent = isAdmin ? "Sair edição" : "Editar";
    editModeBtn.classList.toggle("active", isAdmin);
    addProductBtn.classList.toggle("hidden", !isAdmin);
  }

  function setProductDialogMode(isNew) {
    editCodigoWrapEl.classList.toggle("hidden", !isNew);
    editCodigoEl.readOnly = true;
    deleteProductBtn.classList.toggle("hidden", isNew);
    whatsappBtn.classList.toggle("hidden", isNew);
    saveProductBtn.textContent = isNew ? "Cadastrar ração" : "Salvar alterações";
  }

  function nextProductCode() {
    let maxNum = 9000;
    for (const item of products) {
      const n = Number(String(item.codigo || "").replace(/\D+/g, ""));
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
    return String(maxNum + 1);
  }

  function openNewProduct() {
    if (!isAdmin) return;
    const defaultCategory = categoryEl.value !== "all" ? categoryEl.value : "cao";
    const autoCode = nextProductCode();
    currentProduct = {
      id: 0,
      codigo: autoCode,
      descricao: "",
      categoria: defaultCategory,
      preco: null,
      saldo: "-",
      total: "-",
      image: "",
      _isNew: true,
    };
    pendingImageDataUrl = null;
    editFeedbackEl.textContent = "";
    editFeedbackEl.classList.remove("error");
    dialogImageEl.src = "./logo-casa-racao.png";
    dialogImageEl.alt = "Nova ração";
    dialogTitleEl.textContent = "Nova ração";
    dialogCodeEl.textContent = `Código automático: ${autoCode}`;
    dialogPriceEl.textContent = "";
    dialogCategoryEl.textContent = "";
    editCodigoEl.value = autoCode;
    editDescricaoEl.value = "";
    editPrecoEl.value = "";
    editCategoriaEl.value = defaultCategory;
    setProductDialogMode(true);
    editPanelEl.classList.remove("hidden");
    if (typeof dialogEl.showModal === "function") dialogEl.showModal();
  }

  function openProduct(codigo) {
    const item = products.find((p) => p.codigo === codigo);
    if (!item) return;
    currentProduct = { ...item, _isNew: false };
    pendingImageDataUrl = null;
    editFeedbackEl.textContent = "";
    editFeedbackEl.classList.remove("error");
    dialogImageEl.src = item.image || "./logo-casa-racao.png";
    dialogImageEl.alt = item.descricao;
    dialogTitleEl.textContent = item.descricao;
    dialogCodeEl.textContent = `Código ${item.codigo}`;
    dialogPriceEl.textContent = formatMoney(item.preco);
    dialogCategoryEl.textContent = CATEGORY_LABELS[item.categoria] || "Outros";
    editDescricaoEl.value = item.descricao || "";
    editPrecoEl.value = item.preco != null ? String(item.preco).replace(".", ",") : "";
    editCategoriaEl.value = item.categoria || "outro";
    setProductDialogMode(false);
    editPanelEl.classList.toggle("hidden", !isAdmin);
    if (typeof dialogEl.showModal === "function") dialogEl.showModal();
  }

  function filteredProducts() {
    const q = normalize(searchEl.value.trim());
    const category = categoryEl.value;
    return products.filter((item) => {
      const okCategory = category === "all" || item.categoria === category;
      const hay = normalize(`${item.descricao} ${item.codigo}`);
      return okCategory && (!q || hay.includes(q));
    });
  }

  function render() {
    const list = filteredProducts();
    countEl.textContent = `${list.length} produto${list.length === 1 ? "" : "s"}`;
    if (!list.length) {
      gridEl.innerHTML = '<p class="muted">Nenhum produto encontrado.</p>';
      return;
    }
    gridEl.innerHTML = list
      .map((item) => {
        const img = item.image || "./logo-casa-racao.png";
        return `
          <button class="product-card" type="button" data-codigo="${escapeHtml(item.codigo)}">
            <img src="${escapeHtml(img)}" alt="${escapeHtml(item.descricao)}" loading="lazy" decoding="async" />
            <div class="product-info">
              <strong>${escapeHtml(item.descricao)}</strong>
              <span class="code">Cód. ${escapeHtml(item.codigo)}</span>
              <span class="price">${formatMoney(item.preco)}</span>
            </div>
          </button>
        `;
      })
      .join("");
  }

  function mapApiProduct(row) {
    const codigo = String(row.codigo || "").trim();
    const localImage = `./images/${codigo}.jpg`;
    const hasLocal = Boolean(codigo);
    return {
      id: row.id,
      codigo,
      descricao: row.descricao,
      categoria: row.categoria || "outro",
      preco: row.custo_unit ?? row.preco ?? null,
      image: row.image_url
        ? (row.image_url.startsWith("http") ? row.image_url : absoluteUrl(row.image_url.replace(/^\//, "../")))
        : (hasLocal ? localImage : ""),
      saldo: row.saldo || "-",
      total: row.total || "-",
      ativo: row.ativo ?? 1,
    };
  }

  async function loadStoreSettings() {
    try {
      const response = await fetch(apiUrl("public-store-settings"), { credentials: "same-origin" });
      const data = await response.json();
      const fromApi = String(data?.settings?.whatsapp || "").replace(/\D+/g, "");
      if (fromApi) storeWhatsapp = fromApi;
    } catch (_) {
      /* mantém fallback da loja */
    }
  }

  async function checkAdminSession() {
    try {
      const response = await fetch(apiUrl("me"), { credentials: "same-origin" });
      const data = await response.json();
      isAdmin = Boolean(data?.user?.is_admin);
    } catch (_) {
      isAdmin = false;
    }
    updateEditModeButton();
  }

  async function loadProducts() {
    if (navigator.onLine) {
      try {
        const response = await fetch(apiUrl("products"), { credentials: "same-origin" });
        const data = await response.json();
        if (response.ok && Array.isArray(data.products)) {
          products = data.products
            .filter((row) => row.ativo !== 0)
            .map(mapApiProduct)
            .map((item) => {
              // Prefer catalogo local image when present
              if (item.codigo) item.image = `./images/${item.codigo}.jpg?v=${Date.now() % 100000}`;
              return item;
            });
          cacheHintEl.textContent = "Catálogo atualizado do servidor";
          render();
          warmupImageCache();
          return;
        }
      } catch (_) {
        /* fallback local */
      }
    }

    const response = await fetch("./products.json", { cache: "no-cache" });
    if (!response.ok) throw new Error("Falha ao carregar catálogo.");
    const data = await response.json();
    products = Array.isArray(data.products) ? data.products : [];
    cacheHintEl.textContent = navigator.onLine ? "Catálogo local" : "Modo offline";
    render();
    if (navigator.onLine) warmupImageCache();
  }

  function warmupImageCache() {
    if (!navigator.serviceWorker || !navigator.serviceWorker.controller) return;
    const urls = products.map((item) => item.image).filter(Boolean);
    const chunkSize = 40;
    let index = 0;

    function sendNext() {
      if (index >= urls.length) {
        cacheHintEl.textContent = "Catálogo e fotos disponíveis offline";
        return;
      }
      const chunk = urls.slice(index, index + chunkSize);
      index += chunkSize;
      navigator.serviceWorker.controller.postMessage({ type: "CACHE_URLS", urls: chunk });
      setTimeout(sendNext, 700);
    }

    cacheHintEl.textContent = "Preparando fotos para uso offline...";
    sendNext();
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Falha ao ler a foto."));
      reader.readAsDataURL(file);
    });
  }

  // Converte qualquer formato (png/webp/etc.) para JPEG no navegador,
  // pois o servidor pode não ter biblioteca de imagem instalada.
  async function fileToJpegDataUrl(file) {
    const rawDataUrl = await readFileAsDataUrl(file);
    const image = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Formato de foto não suportado."));
      img.src = rawDataUrl;
    });

    const maxSide = 1600;
    let { width, height } = image;
    if (width > maxSide || height > maxSide) {
      const scale = Math.min(maxSide / width, maxSide / height);
      width = Math.max(1, Math.round(width * scale));
      height = Math.max(1, Math.round(height * scale));
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(image, 0, 0, width, height);

    const jpegDataUrl = canvas.toDataURL("image/jpeg", 0.85);
    if (!jpegDataUrl.startsWith("data:image/jpeg")) {
      throw new Error("Não foi possível converter a foto.");
    }
    return jpegDataUrl;
  }

  async function saveProductEdits() {
    if (!currentProduct || !isAdmin) return;
    const isNew = Boolean(currentProduct._isNew || !currentProduct.id);
    let codigo = isNew ? editCodigoEl.value.trim() : String(currentProduct.codigo || "").trim();
    const descricao = editDescricaoEl.value.trim();

    if (isNew && !codigo) {
      codigo = nextProductCode();
      editCodigoEl.value = codigo;
    }
    if (!codigo) {
      editFeedbackEl.textContent = "Não foi possível gerar o código.";
      editFeedbackEl.classList.add("error");
      return;
    }
    if (!descricao) {
      editFeedbackEl.textContent = "Informe o nome da ração.";
      editFeedbackEl.classList.add("error");
      return;
    }

    currentProduct.codigo = codigo;
    editFeedbackEl.textContent = isNew ? "Cadastrando..." : "Salvando...";
    editFeedbackEl.classList.remove("error");

    try {
      if (pendingImageDataUrl) {
        const uploadResponse = await fetch(apiUrl("upload-product-image"), {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            codigo,
            image_base64: pendingImageDataUrl,
          }),
        });
        const uploadData = await uploadResponse.json();
        if (!uploadResponse.ok || !uploadData.ok) {
          throw new Error(uploadData.message || "Falha ao enviar a foto.");
        }
        currentProduct.image = uploadData.catalog_image || `./images/${codigo}.jpg?v=${Date.now()}`;
        dialogImageEl.src = currentProduct.image;
      }

      const payload = {
        id: isNew ? 0 : currentProduct.id || 0,
        codigo,
        descricao,
        custo_unit: String(parseMoney(editPrecoEl.value)).replace(".", ","),
        saldo: currentProduct.saldo || "-",
        total: currentProduct.total || "-",
        image_url: pendingImageDataUrl || currentProduct.image ? `/site/images/${codigo}.jpg` : "",
        categoria: editCategoriaEl.value,
        ativo: 1,
      };

      const response = await fetch(apiUrl("products"), {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.message || "Falha ao salvar.");

      const saved = mapApiProduct(data.product);
      saved.image = `./images/${saved.codigo}.jpg?v=${Date.now()}`;
      const idx = products.findIndex((p) => p.codigo === saved.codigo);
      if (idx >= 0) products[idx] = saved;
      else products.push(saved);
      currentProduct = { ...saved, _isNew: false };
      pendingImageDataUrl = null;
      dialogTitleEl.textContent = saved.descricao;
      dialogCodeEl.textContent = `Código ${saved.codigo}`;
      dialogPriceEl.textContent = formatMoney(saved.preco);
      dialogCategoryEl.textContent = CATEGORY_LABELS[saved.categoria] || "Outros";
      dialogImageEl.src = saved.image || "./logo-casa-racao.png";
      setProductDialogMode(false);
      editFeedbackEl.textContent = isNew ? "Ração cadastrada com sucesso." : "Salvo com sucesso.";
      render();
    } catch (error) {
      editFeedbackEl.textContent = error.message || "Erro ao salvar.";
      editFeedbackEl.classList.add("error");
    }
  }

  async function shareOnWhatsApp() {
    if (!currentProduct) return;
    const price = formatMoney(currentProduct.preco);
    const text = [
      `*${currentProduct.descricao}*`,
      `Valor: ${price}`,
      "",
      "Casa Das Rações e clinica veterinaria",
    ]
      .filter(Boolean)
      .join("\n");

    const digits = String(storeWhatsapp || "551837434704").replace(/\D+/g, "");
    const phone = digits.startsWith("55") ? digits : `55${digits}`;

    // Tenta compartilhar COM a foto anexada (Web Share API do celular).
    try {
      const imgSrc = currentProduct.image || `./images/${currentProduct.codigo}.jpg`;
      const imageResponse = await fetch(imgSrc);
      if (imageResponse.ok) {
        const blob = await imageResponse.blob();
        const file = new File([blob], `${currentProduct.codigo}.jpg`, {
          type: blob.type || "image/jpeg",
        });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: currentProduct.descricao,
            text,
          });
          return;
        }
      }
    } catch (_) {
      /* sem suporte a anexo -> cai no link só com texto */
    }

    // Fallback: abre a conversa da loja com o texto (sem foto).
    const waUrl = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
    window.open(waUrl, "_blank", "noopener");
  }

  searchEl.addEventListener("input", render);
  categoryEl.addEventListener("change", render);
  gridEl.addEventListener("click", (event) => {
    const card = event.target.closest(".product-card");
    if (!card) return;
    openProduct(card.getAttribute("data-codigo"));
  });
  closeDialogBtn.addEventListener("click", () => dialogEl.close());
  whatsappBtn.addEventListener("click", () => {
    shareOnWhatsApp().catch(() => {});
  });
  async function deleteCurrentProduct() {
    if (!currentProduct || !isAdmin) return;
    const name = currentProduct.descricao || currentProduct.codigo;
    const ok = window.confirm(`Excluir "${name}" do catálogo?\nEssa ação não pode ser desfeita.`);
    if (!ok) return;

    editFeedbackEl.textContent = "Excluindo...";
    editFeedbackEl.classList.remove("error");
    try {
      const id = Number(currentProduct.id || 0);
      if (!id) throw new Error("Produto sem ID para excluir.");
      const response = await fetch(apiUrl("products") + `&id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        throw new Error(data.message || "Falha ao excluir.");
      }

      products = products.filter((p) => p.codigo !== currentProduct.codigo);
      currentProduct = null;
      pendingImageDataUrl = null;
      dialogEl.close();
      render();
    } catch (error) {
      editFeedbackEl.textContent = error.message || "Erro ao excluir.";
      editFeedbackEl.classList.add("error");
    }
  }

  saveProductBtn.addEventListener("click", () => {
    saveProductEdits().catch(() => {});
  });
  deleteProductBtn.addEventListener("click", () => {
    deleteCurrentProduct().catch(() => {});
  });
  async function applyImageFile(file) {
    if (!file || !String(file.type || "").startsWith("image/")) {
      throw new Error("Cole ou escolha uma imagem (print da ração).");
    }
    editFeedbackEl.textContent = "Preparando foto...";
    editFeedbackEl.classList.remove("error");
    pendingImageDataUrl = await fileToJpegDataUrl(file);
    dialogImageEl.src = pendingImageDataUrl;
    editFeedbackEl.textContent = "Nova foto pronta. Toque em Salvar.";
    editFeedbackEl.classList.remove("error");
  }

  cameraInputEl.addEventListener("change", async () => {
    const file = cameraInputEl.files && cameraInputEl.files[0];
    if (!file) return;
    try {
      await applyImageFile(file);
    } catch (error) {
      editFeedbackEl.textContent = error.message;
      editFeedbackEl.classList.add("error");
    }
  });

  // Colar print (Ctrl+V / Cmd+V) ou arrastar imagem na área da foto
  async function handlePasteImage(event) {
    if (!isAdmin || !currentProduct || editPanelEl.classList.contains("hidden")) return;
    const items = event.clipboardData && event.clipboardData.items;
    if (!items) return;
    let imageFile = null;
    for (const item of items) {
      if (item.type && item.type.startsWith("image/")) {
        imageFile = item.getAsFile();
        break;
      }
    }
    if (!imageFile) return;
    event.preventDefault();
    try {
      await applyImageFile(imageFile);
    } catch (error) {
      editFeedbackEl.textContent = error.message;
      editFeedbackEl.classList.add("error");
    }
  }

  document.addEventListener("paste", (event) => {
    handlePasteImage(event).catch(() => {});
  });

  if (photoDropZoneEl) {
    photoDropZoneEl.addEventListener("dragover", (event) => {
      event.preventDefault();
      photoDropZoneEl.classList.add("drag-over");
    });
    photoDropZoneEl.addEventListener("dragleave", () => {
      photoDropZoneEl.classList.remove("drag-over");
    });
    photoDropZoneEl.addEventListener("drop", async (event) => {
      event.preventDefault();
      photoDropZoneEl.classList.remove("drag-over");
      if (!isAdmin || !currentProduct) return;
      const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
      try {
        await applyImageFile(file);
      } catch (error) {
        editFeedbackEl.textContent = error.message;
        editFeedbackEl.classList.add("error");
      }
    });
  }

  addProductBtn.addEventListener("click", () => openNewProduct());
  function clearLoginFields() {
    loginEmailEl.value = "";
    loginPasswordEl.value = "";
    loginFeedbackEl.textContent = "";
    loginFeedbackEl.classList.remove("error");
  }

  editModeBtn.addEventListener("click", async () => {
    if (isAdmin) {
      try {
        await fetch(apiUrl("logout"), { method: "POST", credentials: "same-origin" });
      } catch (_) {}
      isAdmin = false;
      updateEditModeButton();
      editPanelEl.classList.add("hidden");
      return;
    }
    clearLoginFields();
    if (typeof loginDialogEl.showModal === "function") loginDialogEl.showModal();
  });

  loginCancelBtn.addEventListener("click", () => {
    clearLoginFields();
    loginDialogEl.close();
  });
  loginFormEl.addEventListener("submit", async (event) => {
    event.preventDefault();
    loginFeedbackEl.textContent = "Entrando...";
    loginFeedbackEl.classList.remove("error");
    try {
      const response = await fetch(apiUrl("login"), {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmailEl.value.trim(),
          password: loginPasswordEl.value,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.message || "Falha no login.");
      isAdmin = Boolean(data.user?.is_admin);
      if (!isAdmin) throw new Error("Esta conta não é admin.");
      updateEditModeButton();
      clearLoginFields();
      loginDialogEl.close();
      if (currentProduct) editPanelEl.classList.remove("hidden");
    } catch (error) {
      loginPasswordEl.value = "";
      loginFeedbackEl.textContent = error.message;
      loginFeedbackEl.classList.add("error");
    }
  });

  window.addEventListener("online", updateOnlineBadge);
  window.addEventListener("offline", updateOnlineBadge);

  updateOnlineBadge();
  updateEditModeButton();
  Promise.all([checkAdminSession(), loadStoreSettings(), loadProducts()]).catch((error) => {
    countEl.textContent = "Erro ao carregar";
    gridEl.innerHTML = `<p class="muted">${escapeHtml(error.message)}</p>`;
  });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
})();
