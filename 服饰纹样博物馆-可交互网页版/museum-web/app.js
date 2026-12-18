(() => {
  "use strict";

  const stage = document.getElementById("stage");
  const slides = Array.from(document.querySelectorAll(".slide"));
  const totalSlides = slides.length;
  const pageNow = document.getElementById("pageNow");
  const prevButton = document.getElementById("prevButton");
  const nextButton = document.getElementById("nextButton");
  const homeButton = document.getElementById("homeButton");
  const fullscreenButton = document.getElementById("fullscreenButton");
  const toastEl = document.getElementById("toast");

  let currentSlide = 1;
  let toastTimer = null;
  let guideOpening = false;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const isMobile = () => window.innerWidth <= 760;

  function fitStage() {
    if (isMobile()) {
      stage.style.transform = "none";
      return;
    }
    const scale = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
    stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  }
  window.addEventListener("resize", fitStage);
  fitStage();

  function showToast(message, duration = 1400) {
    window.clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    toastTimer = window.setTimeout(() => toastEl.classList.remove("is-visible"), duration);
  }

  function modalIsOpen() {
    return Boolean(document.querySelector(".modal-layer.is-open"));
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    document.querySelectorAll(".modal-layer.is-open").forEach((item) => {
      item.classList.remove("is-open");
      item.setAttribute("aria-hidden", "true");
    });
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
  }

  document.querySelectorAll(".modal-layer").forEach((modal) => {
    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeModal(modal);
    });
  });
  document.querySelectorAll("[data-close-modal]").forEach((button) => {
    button.addEventListener("click", () => closeModal(document.getElementById(button.dataset.closeModal)));
  });

  function parseInitialSlide() {
    const params = new URLSearchParams(window.location.search);
    const querySlide = Number(params.get("slide"));
    if (Number.isInteger(querySlide) && querySlide >= 1 && querySlide <= totalSlides) return querySlide;
    const match = window.location.hash.match(/^#p(\d+)$/);
    if (match) {
      const hashSlide = Number(match[1]);
      if (hashSlide >= 1 && hashSlide <= totalSlides) return hashSlide;
    }
    return 1;
  }

  function goToSlide(number, options = {}) {
    const target = clamp(Number(number), 1, totalSlides);
    if (!Number.isFinite(target)) return;

    if (currentSlide === 2 && target !== 2) {
      const video = document.getElementById("introVideo");
      if (video) video.pause();
    }

    currentSlide = target;
    slides.forEach((slide) => {
      const active = Number(slide.dataset.slide) === target;
      slide.classList.toggle("is-active", active);
      if (active) slide.scrollTop = 0;
    });
    stage.dataset.currentSlide = String(target);
    pageNow.textContent = String(target).padStart(2, "0");
    prevButton.style.opacity = target === 1 ? ".3" : "1";
    nextButton.style.opacity = target === totalSlides ? ".3" : "1";
    if (options.hash !== false) {
      try {
        window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}#p${target}`);
      } catch (_) {}
    }
    enterSlide(target);
  }

  function enterSlide(number) {
    switch (number) {
      case 3: resetGuide(); break;
      case 4: break;
      case 6: break;
      case 7: resetAnimalLesson(); break;
      case 8: break;
      case 9: resetMotifWall(); break;
      case 10: resetContemporary(); break;
      case 11: resetCardGameIfNeeded(); break;
      case 12: resetSendHome(); break;
      case 13: refreshDesignSlide(); break;
      default: break;
    }
  }

  prevButton.addEventListener("click", () => { if (currentSlide > 1) goToSlide(currentSlide - 1); });
  nextButton.addEventListener("click", () => { if (currentSlide < totalSlides) goToSlide(currentSlide + 1); });
  homeButton.addEventListener("click", () => goToSlide(3));
  document.querySelectorAll("[data-go]:not(.guide-portal)").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      goToSlide(Number(button.dataset.go));
    });
  });

  document.addEventListener("keydown", (event) => {
    const tag = (event.target && event.target.tagName) || "";
    if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
    if (event.key === "Escape" && modalIsOpen()) {
      document.querySelectorAll(".modal-layer.is-open").forEach(closeModal);
      return;
    }
    if (modalIsOpen()) return;
    if (currentSlide === 1 && (event.key === " " || event.key === "Enter")) {
      event.preventDefault();
      goToSlide(2);
    } else if (event.key === "ArrowRight" || event.key === "PageDown") {
      event.preventDefault();
      if (currentSlide < totalSlides) goToSlide(currentSlide + 1);
    } else if (event.key === "ArrowLeft" || event.key === "PageUp") {
      event.preventDefault();
      if (currentSlide > 1) goToSlide(currentSlide - 1);
    }
  });

  fullscreenButton.addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch (_) {
      showToast("当前浏览器不支持全屏");
    }
  });

  // 02 Video: the supplied file already contains subtitles and is H.264 + AAC.
  const video = document.getElementById("introVideo");
  const videoPlay = document.getElementById("videoPlay");
  const videoToggle = document.getElementById("videoToggle");
  const videoReplay = document.getElementById("videoReplay");
  const videoMute = document.getElementById("videoMute");
  const videoFallback = document.getElementById("videoFallback");

  async function playVideo() {
    try {
      await video.play();
      videoPlay.classList.add("is-hidden");
      videoToggle.textContent = "暂停";
    } catch (_) {
      showToast("视频暂时无法播放");
    }
  }
  videoPlay.addEventListener("click", playVideo);
  videoToggle.addEventListener("click", async () => {
    if (video.paused) await playVideo();
    else {
      video.pause();
      videoToggle.textContent = "播放";
    }
  });
  videoReplay.addEventListener("click", async () => {
    video.currentTime = 0;
    await playVideo();
  });
  videoMute.addEventListener("click", () => {
    video.muted = !video.muted;
    videoMute.textContent = video.muted ? "取消静音" : "静音";
  });
  video.addEventListener("play", () => {
    videoPlay.classList.add("is-hidden");
    videoToggle.textContent = "暂停";
  });
  video.addEventListener("pause", () => {
    videoPlay.classList.remove("is-hidden");
    videoToggle.textContent = "播放";
  });
  video.addEventListener("ended", () => goToSlide(3));
  video.addEventListener("error", () => { videoFallback.hidden = false; });
  video.querySelector("source").addEventListener("error", () => { videoFallback.hidden = false; });

  // 03 Guide: opening a hall is a short door-light transition.
  function resetGuide() {
    guideOpening = false;
    document.querySelectorAll(".guide-portal").forEach((portal) => {
      portal.classList.remove("is-opening");
      portal.disabled = false;
    });
  }
  document.querySelectorAll(".guide-portal").forEach((portal) => {
    portal.addEventListener("click", () => {
      if (guideOpening) return;
      guideOpening = true;
      portal.disabled = true;
      portal.classList.add("is-opening");
      window.setTimeout(() => goToSlide(Number(portal.dataset.go)), isMobile() ? 360 : 540);
    });
  });

  // Knowledge panels shared by the emperor, officials, and folk costume halls.
  const knowledgeIcons = {
    circle: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="23"/><path d="M21 33c7-14 18-15 24-5 5 8-3 15-11 10-6-3-7-10 0-14 9-5 18 3 14 12"/></svg>',
    position: '<svg viewBox="0 0 64 64"><path d="M32 9v46M18 17c7 9 21 9 28 0M18 47c7-9 21-9 28 0"/><circle cx="32" cy="20" r="4"/><circle cx="22" cy="17" r="3"/><circle cx="42" cy="17" r="3"/></svg>',
    claws: '<svg viewBox="0 0 64 64"><path d="M10 42c15-4 24-15 29-31M20 48c11-6 17-17 19-32M31 50c9-8 13-20 13-34M43 45c6-8 9-17 9-26"/></svg>',
    crown: '<svg viewBox="0 0 64 64"><path d="m10 24 11 12 11-21 11 21 11-12-5 28H15Z"/><path d="M17 57h30"/></svg>',
    crane: '<svg viewBox="0 0 64 64"><path d="M11 46c13-3 23-13 27-30 4 8 10 12 16 15M14 50c12-4 21-12 26-24M25 49c5 5 12 7 18 6M38 28c5 4 11 5 16 2"/></svg>',
    qilin: '<svg viewBox="0 0 64 64"><path d="M15 43c3-15 15-24 29-19 6 2 9 9 6 15-5 10-18 16-31 11M22 25 17 12l12 10M42 23l9-9-2 15M24 46v9M43 44v11M28 30c3-2 8-2 12 0"/></svg>',
    bird: '<svg viewBox="0 0 64 64"><path d="M9 45c12-4 19-14 22-30 6 7 13 11 22 12M17 50c11-2 19-8 27-18M30 25c5 3 10 4 16 4M27 50l8 8 8-8"/></svg>',
    beast: '<svg viewBox="0 0 64 64"><path d="M10 43c7-14 20-20 34-13 9 4 11 14 4 21-8 8-23 8-35 2M16 30 11 16l13 9M43 25l8-11 3 15M23 49v9M44 49v9"/></svg>',
    cloud: '<svg viewBox="0 0 64 64"><path d="M11 43c-5-7 0-15 8-15 3-10 16-14 24-6 9-1 16 6 12 14 7 2 8 12 1 15H17c-5 0-8-3-6-8Z"/><path d="M27 38c5-8 12-10 20-6"/></svg>',
    branch: '<svg viewBox="0 0 64 64"><path d="M8 53c17-4 24-18 30-32 5-11 13-15 20-13M20 46c10-3 17-10 21-20M22 30c9 1 17-2 23-10"/><circle cx="17" cy="47" r="5"/><circle cx="29" cy="32" r="5"/><circle cx="43" cy="25" r="5"/></svg>',
    pair: '<svg viewBox="0 0 64 64"><circle cx="21" cy="32" r="10"/><circle cx="43" cy="32" r="10"/><path d="M21 12v10M43 42v10"/></svg>'
  };

  const knowledgeData = {
    emperor: {
      title: "团龙纹",
      pinyin: "Tuán lóng wén",
      italian: "Motivo del drago circolare",
      cards: [
        { label: "形态", icon: "circle", zh: "龙盘成圆形。", pinyin: "Lóng pán chéng yuánxíng.", it: "Il drago si avvolge in cerchio." },
        { label: "位置", icon: "position", zh: "多在胸前和两肩。", pinyin: "Duō zài xiōngqián hé liǎng jiān.", it: "Si trova spesso sul petto e sulle due spalle." },
        { label: "五爪四爪", icon: "claws", zh: "五爪为龙，四爪为蟒。", pinyin: "Wǔ zhǎo wéi lóng, sì zhǎo wéi mǎng.", it: "Cinque artigli: drago; quattro artigli: mang." },
        { label: "皇帝标志", icon: "crown", zh: "五爪龙、明黄色：皇帝的标志。", pinyin: "Wǔzhǎo lóng, mínghuángsè: huángdì de biāozhì.", it: "Drago a cinque artigli e giallo imperiale: segni dell’imperatore." }
      ]
    },
    official: {
      title: "官员补子",
      pinyin: "Guānyuán bǔzi",
      italian: "Distintivi di rango dei funzionari",
      cards: [
        { label: "仙鹤纹", icon: "crane", zh: "仙鹤纹：高尚、纯洁、长寿。", pinyin: "Xiānhè wén: gāoshàng, chúnjié, chángshòu.", it: "Motivo della gru: elevatezza morale, purezza, longevità." },
        { label: "麒麟纹", icon: "qilin", zh: "麒麟纹：吉祥、威武。", pinyin: "Qílín wén: jíxiáng, wēiwǔ.", it: "Motivo del qilin: buon auspicio, forza." },
        { label: "文禽", icon: "bird", zh: "文官绣飞禽。", pinyin: "Wénguān xiù fēiqín.", it: "I funzionari civili ricamano uccelli." },
        { label: "武兽", icon: "beast", zh: "武官绣走兽——文禽武兽。", pinyin: "Wǔguān xiù zǒushòu — wén qín wǔ shòu.", it: "I funzionari militari ricamano animali terrestri: uccelli e belve." }
      ]
    },
    folk: {
      title: "民间吉祥纹",
      pinyin: "Mínjiān jíxiáng wén",
      italian: "Motivi popolari beneauguranti",
      cards: [
        { label: "祥云纹", icon: "cloud", zh: "祥云纹：好运多多、平平安安。", pinyin: "Xiángyún wén: hǎoyùn duōduō, píngpíng’ān’ān.", it: "Motivo delle nuvole auspiciose: auspicio, pace e serenità." },
        { label: "缠枝纹", icon: "branch", zh: "缠枝纹：生命延续、福气不断。", pinyin: "Chánzhī wén: shēngmìng yánxù, fúqi bùduàn.", it: "Motivo dei tralci intrecciati: vitalità, lunga vita e felicità." },
        { label: "男女服饰", icon: "pair", zh: "民间吉祥纹，男女服饰都常用。", pinyin: "Mínjiān jíxiáng wén, nánnǚ fúshì dōu chángyòng.", it: "Motivi beneauguranti usati sia su abiti maschili sia femminili." }
      ]
    }
  };

  function renderKnowledgePanel(panel, key) {
    const data = knowledgeData[key];
    panel.replaceChildren();
    const head = document.createElement("div");
    head.className = "knowledge-head";
    const title = document.createElement("h2");
    title.className = "title";
    title.textContent = data.title;
    const pinyin = document.createElement("div");
    pinyin.className = "pinyin";
    pinyin.textContent = data.pinyin;
    const it = document.createElement("p");
    it.textContent = data.italian;
    head.append(title, pinyin, it);

    const buttons = document.createElement("div");
    buttons.className = "knowledge-buttons";
    const detail = document.createElement("article");
    detail.className = "knowledge-detail is-empty";
    detail.innerHTML = `<div class="knowledge-symbol">${knowledgeIcons.circle}</div>`;

    data.cards.forEach((card, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "knowledge-button";
      button.dataset.cardIndex = String(index);
      button.innerHTML = `${knowledgeIcons[card.icon]}<span>${card.label}</span>`;
      button.addEventListener("click", () => {
        buttons.querySelectorAll(".knowledge-button").forEach((item) => item.classList.remove("is-active"));
        button.classList.add("is-active");
        detail.classList.remove("is-empty");
        detail.replaceChildren();
        const zh = document.createElement("div");
        zh.className = "kd-zh";
        zh.textContent = card.zh;
        const py = document.createElement("div");
        py.className = "kd-pinyin pinyin";
        py.textContent = card.pinyin;
        const italian = document.createElement("div");
        italian.className = "kd-it";
        italian.textContent = card.it;
        detail.append(zh, py, italian);
      });
      buttons.appendChild(button);
    });
    panel.append(head, buttons, detail);
  }

  function openKnowledge(key) {
    const content = document.getElementById("knowledgeModalContent");
    renderKnowledgePanel(content, key);
    openModal("knowledgeModal");
  }
  document.querySelectorAll("[data-knowledge-open]").forEach((button) => {
    button.addEventListener("click", () => openKnowledge(button.dataset.knowledgeOpen));
  });

  // Real-time source-image magnifier: desktop hover and touch dragging.
  document.querySelectorAll("[data-lens]").forEach((viewport) => {
    const dot = viewport.querySelector(".lens-dot");
    const lens = viewport.querySelector(".lens-circle");
    const frame = viewport.closest(".exhibit-frame");
    const zoomButtons = Array.from(frame.querySelectorAll(".zoom-options button"));
    let activePointer = null;

    function updateLens(clientX, clientY) {
      const rect = viewport.getBoundingClientRect();
      const xRatio = clamp((clientX - rect.left) / rect.width, 0, 1);
      const yRatio = clamp((clientY - rect.top) / rect.height, 0, 1);
      const zoom = Number(viewport.dataset.zoom) || 2.5;
      lens.style.backgroundImage = `url("${viewport.dataset.src}")`;
      lens.style.backgroundSize = `${zoom * 100}% ${zoom * 100}%`;
      lens.style.backgroundPosition = `${xRatio * 100}% ${yRatio * 100}%`;
      dot.style.left = `${xRatio * 100}%`;
      dot.style.top = `${yRatio * 100}%`;

      const widthRatio = lens.offsetWidth / viewport.clientWidth;
      const heightRatio = widthRatio * (viewport.clientWidth / viewport.clientHeight);
      let lensLeft = xRatio + 0.055;
      if (lensLeft + widthRatio > 1) lensLeft = xRatio - widthRatio - 0.055;
      lensLeft = clamp(lensLeft, 0, 1 - widthRatio);
      let lensTop = yRatio - heightRatio / 2;
      lensTop = clamp(lensTop, 0, 1 - heightRatio);
      lens.style.left = `${lensLeft * 100}%`;
      lens.style.top = `${lensTop * 100}%`;
      viewport.classList.add("is-active");
    }

    function hideLens() {
      viewport.classList.remove("is-active");
      activePointer = null;
    }

    zoomButtons.forEach((button) => {
      button.addEventListener("click", () => {
        viewport.dataset.zoom = button.dataset.zoom;
        zoomButtons.forEach((item) => item.classList.toggle("is-active", item === button));
      });
    });

    viewport.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") updateLens(event.clientX, event.clientY);
    });
    viewport.addEventListener("pointermove", (event) => {
      if (event.pointerType === "mouse" || event.pointerId === activePointer) {
        updateLens(event.clientX, event.clientY);
      }
    });
    viewport.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse" && activePointer === null) hideLens();
    });
    viewport.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      activePointer = event.pointerId;
      viewport.setPointerCapture(event.pointerId);
      updateLens(event.clientX, event.clientY);
      if (isMobile()) event.preventDefault();
    });
    viewport.addEventListener("pointerup", hideLens);
    viewport.addEventListener("pointercancel", hideLens);
  });

  // 07 Animal lesson: random reveal guessing, then touch-friendly sorting.
  const animalData = [
    { id: "jinji", zone: "civil", name: "锦鸡", pinyin: "Jǐnjī", it: "fagiano dorato", img: "assets/animal_jinji.jpg" },
    { id: "peacock", zone: "civil", name: "孔雀", pinyin: "Kǒngquè", it: "pavone", img: "assets/animal_peacock.jpg" },
    { id: "goose", zone: "civil", name: "雁", pinyin: "Yàn", it: "oca selvatica", img: "assets/animal_goose.jpg" },
    { id: "lion", zone: "military", name: "狮子", pinyin: "Shīzi", it: "leone", img: "assets/animal_lion.jpg" },
    { id: "tiger", zone: "military", name: "虎", pinyin: "Hǔ", it: "tigre", img: "assets/animal_tiger.jpg" },
    { id: "bear", zone: "military", name: "熊", pinyin: "Xióng", it: "orso", img: "assets/animal_bear.jpg" }
  ];
  const animalState = { order: [], index: 0, summaryTimer: null };
  const animalGuessStage = document.getElementById("animalGuessStage");
  const animalSortStage = document.getElementById("animalSortStage");
  const animalSummary = document.getElementById("animalSummary");
  const animalTray = document.getElementById("animalTray");

  function shuffleList(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function resetAnimalLesson() {
    window.clearTimeout(animalState.summaryTimer);
    animalState.order = shuffleList(animalData.map((item) => item.id));
    animalState.index = 0;
    animalSortStage.hidden = true;
    animalSummary.hidden = true;
    animalGuessStage.hidden = false;
    document.querySelectorAll(".drop-zone").forEach((zone) => zone.classList.remove("is-correct", "is-over"));
    document.querySelectorAll(".zone-items").forEach((region) => region.replaceChildren());
    animalTray.replaceChildren();
    renderAnimalGuess();
  }

  function renderAnimalGuess() {
    const id = animalState.order[animalState.index];
    const item = animalData.find((entry) => entry.id === id);
    animalGuessStage.replaceChildren();
    const card = document.createElement("div");
    card.className = "guess-card";
    card.innerHTML = `
      <div class="guess-image" role="button" tabindex="0" aria-label="纹样图片">
        <img src="${item.img}" alt="待辨认的动物补子" draggable="false">
      </div>
      <div class="guess-label"><b>${item.name}</b><small>${item.pinyin} · ${item.it}</small></div>
      <button class="guess-next" type="button" aria-label="下一张">→</button>
    `;
    const image = card.querySelector(".guess-image");
    const next = card.querySelector(".guess-next");
    function reveal() {
      card.classList.add("is-revealed");
    }
    image.addEventListener("click", reveal);
    image.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        reveal();
      }
    });
    next.addEventListener("click", () => {
      animalState.index += 1;
      if (animalState.index >= animalState.order.length) startAnimalSort();
      else renderAnimalGuess();
    });
    animalGuessStage.appendChild(card);
  }

  function makeAnimalDragCard(item) {
    const card = document.createElement("div");
    card.className = "animal-drag-card";
    card.dataset.animal = item.id;
    card.dataset.expect = item.zone;
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-label", "拖动词样卡");
    card.innerHTML = `<img src="${item.img}" alt="" draggable="false">`;
    bindAnimalDrag(card);
    return card;
  }

  function startAnimalSort() {
    animalGuessStage.hidden = true;
    animalSortStage.hidden = false;
    animalSummary.hidden = true;
    animalTray.replaceChildren();
    document.querySelectorAll(".zone-items").forEach((region) => region.replaceChildren());
    shuffleList(animalData).forEach((item) => animalTray.appendChild(makeAnimalDragCard(item)));
  }

  let animalDrag = null;
  function bindAnimalDrag(card) {
    card.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const rect = card.getBoundingClientRect();
      const ghost = document.createElement("div");
      ghost.className = "drag-ghost";
      const img = card.querySelector("img").cloneNode(true);
      ghost.appendChild(img);
      document.body.appendChild(ghost);
      animalDrag = {
        pointerId: event.pointerId,
        card,
        ghost,
        previousParent: card.parentNode,
        offsetX: event.clientX - rect.left,
        offsetY: event.clientY - rect.top
      };
      card.setPointerCapture(event.pointerId);
      card.classList.add("is-dragging");
      moveAnimalGhost(event.clientX, event.clientY);
      updateAnimalDropHighlight(event.clientX, event.clientY);
      event.preventDefault();
    });
    card.addEventListener("pointermove", (event) => {
      if (!animalDrag || animalDrag.pointerId !== event.pointerId) return;
      moveAnimalGhost(event.clientX, event.clientY);
      updateAnimalDropHighlight(event.clientX, event.clientY);
    });
    card.addEventListener("pointerup", finishAnimalDrag);
    card.addEventListener("pointercancel", finishAnimalDrag);
  }

  function moveAnimalGhost(x, y) {
    if (!animalDrag) return;
    animalDrag.ghost.style.left = `${x - animalDrag.offsetX}px`;
    animalDrag.ghost.style.top = `${y - animalDrag.offsetY}px`;
  }
  function updateAnimalDropHighlight(x, y) {
    document.querySelectorAll(".drop-zone").forEach((zone) => zone.classList.remove("is-over"));
    const target = document.elementFromPoint(x, y);
    const zone = target && target.closest(".drop-zone");
    if (zone) zone.classList.add("is-over");
  }
  function finishAnimalDrag(event) {
    if (!animalDrag || animalDrag.pointerId !== event.pointerId) return;
    const drag = animalDrag;
    animalDrag = null;
    drag.ghost.remove();
    drag.card.classList.remove("is-dragging");
    document.querySelectorAll(".drop-zone").forEach((zone) => zone.classList.remove("is-over"));
    const target = document.elementFromPoint(event.clientX, event.clientY);
    const zone = target && target.closest(".drop-zone");
    if (zone) zone.querySelector(".zone-items").appendChild(drag.card);
    else if (target && target.closest("#animalTray")) animalTray.appendChild(drag.card);
    else drag.previousParent.appendChild(drag.card);
    checkAnimalSort();
  }

  function checkAnimalSort() {
    const cards = Array.from(animalSortStage.querySelectorAll(".animal-drag-card"));
    const placed = cards.filter((card) => card.closest(".drop-zone"));
    if (placed.length !== animalData.length) return;
    const wrong = placed.filter((card) => card.closest(".drop-zone").dataset.zone !== card.dataset.expect);
    if (wrong.length === 0) {
      document.querySelectorAll(".drop-zone").forEach((zone) => zone.classList.add("is-correct"));
      animalState.summaryTimer = window.setTimeout(() => {
        animalSortStage.hidden = true;
        animalSummary.hidden = false;
      }, 650);
    } else {
      wrong.forEach((card) => card.classList.add("is-wrong"));
      window.setTimeout(() => {
        wrong.forEach((card) => {
          card.classList.remove("is-wrong");
          animalTray.appendChild(card);
        });
      }, 550);
    }
  }

  // 09 Cloud and interlocking-branch wall.
  function resetMotifWall() {
    document.querySelectorAll(".motif-tile").forEach((tile) => tile.classList.remove("is-named"));
  }
  document.querySelectorAll(".motif-tile").forEach((tile) => {
    tile.addEventListener("click", () => tile.classList.toggle("is-named"));
  });

  // 10 Contemporary evolution.
  const contemporaryItems = [
    { img: "assets/modern_selah.jpg", brand: "SELAH YANG", kind: "当代服饰 · Abbigliamento contemporaneo", name: "缠枝纹", pinyin: "Chánzhī wén", italian: "Motivo dei tralci intrecciati", alt: "当代服饰中的缠枝纹" },
    { img: "assets/modern_ep.jpg", brand: "雅莹 EP YAYING", kind: "当代服饰 · Abbigliamento contemporaneo", name: "缠枝纹", pinyin: "Chánzhī wén", italian: "Motivo dei tralci intrecciati", alt: "雅莹新中式服装中的缠枝纹" },
    { img: "assets/bag_shanghai_tang.jpg", brand: "SHANGHAI TANG 上海滩", kind: "当代包袋 · Borsa contemporanea", name: "祥云纹", pinyin: "Xiángyún wén", italian: "Motivo delle nuvole auspiciose", alt: "当代包袋中的祥云纹" },
    { img: "assets/bag_losea.jpg", brand: "LOSEA 麓汐", kind: "当代包袋 · Borsa contemporanea", name: "祥云纹", pinyin: "Xiángyún wén", italian: "Motivo delle nuvole auspiciose", alt: "麓汐包袋中的祥云纹" }
  ];
  const contemporaryState = { index: 0, history: [] };
  const contemporaryImage = document.getElementById("contemporaryImage");
  const contemporaryBrand = document.getElementById("contemporaryBrand");
  const contemporaryKind = document.getElementById("contemporaryKind");
  const contemporaryStep = document.getElementById("contemporaryStep");
  const contemporaryReveal = document.getElementById("contemporaryReveal");
  const contemporaryAnswer = document.getElementById("contemporaryAnswer");
  const contemporaryAnswerName = document.getElementById("contemporaryAnswerName");
  const contemporaryAnswerPinyin = document.getElementById("contemporaryAnswerPinyin");
  const contemporaryAnswerItalian = document.getElementById("contemporaryAnswerItalian");
  const contemporaryNext = document.getElementById("contemporaryNext");
  const contemporaryHistory = document.getElementById("contemporaryHistory");
  const workImageWrap = document.querySelector(".work-image-wrap");
  const currentWorkFrame = document.querySelector(".current-work-frame");

  function updateContemporaryRatio() {
    if (contemporaryImage.naturalWidth && contemporaryImage.naturalHeight) {
      currentWorkFrame.style.setProperty("--work-ratio", String(contemporaryImage.naturalWidth / contemporaryImage.naturalHeight));
    }
  }
  contemporaryImage.addEventListener("load", updateContemporaryRatio);
  if (contemporaryImage.complete) updateContemporaryRatio();

  function renderContemporaryHistory() {
    contemporaryHistory.replaceChildren();
    contemporaryState.history.forEach((index) => {
      const item = contemporaryItems[index];
      const thumb = document.createElement("div");
      thumb.className = "history-thumb";
      const img = document.createElement("img");
      img.src = item.img;
      img.alt = "";
      img.draggable = false;
      thumb.appendChild(img);
      contemporaryHistory.appendChild(thumb);
    });
  }
  function renderContemporary() {
    const item = contemporaryItems[contemporaryState.index];
    workImageWrap.classList.add("is-changing");
    window.setTimeout(() => {
      contemporaryImage.src = item.img;
      contemporaryImage.alt = item.alt;
      updateContemporaryRatio();
      contemporaryBrand.textContent = item.brand;
      contemporaryKind.textContent = item.kind;
      contemporaryStep.textContent = `${contemporaryState.index + 1} / ${contemporaryItems.length}`;
      contemporaryAnswerName.textContent = item.name;
      contemporaryAnswerPinyin.textContent = item.pinyin;
      contemporaryAnswerItalian.textContent = item.italian;
      contemporaryAnswer.hidden = true;
      contemporaryReveal.hidden = false;
      contemporaryNext.textContent = contemporaryState.index === contemporaryItems.length - 1 ? "去抽卡 →" : "下一件 →";
      renderContemporaryHistory();
      workImageWrap.classList.remove("is-changing");
    }, 110);
  }
  function resetContemporary() {
    contemporaryState.index = 0;
    contemporaryState.history = [];
    renderContemporary();
  }
  contemporaryReveal.addEventListener("click", () => {
    contemporaryAnswer.hidden = false;
    contemporaryReveal.hidden = true;
  });
  contemporaryNext.addEventListener("click", () => {
    if (contemporaryState.index === contemporaryItems.length - 1) {
      goToSlide(11);
      return;
    }
    contemporaryState.history.push(contemporaryState.index);
    contemporaryState.index += 1;
    renderContemporary();
  });
  document.getElementById("contemporaryZoom").addEventListener("click", () => {
    const item = contemporaryItems[contemporaryState.index];
    openZoom(item.img, item.alt);
  });

  // Global zoom modal.
  const zoomSurface = document.getElementById("zoomSurface");
  const zoomImage = document.getElementById("zoomImage");
  function openZoom(src, alt = "放大后的纹样") {
    zoomImage.src = src;
    zoomImage.alt = alt;
    zoomSurface.classList.remove("is-zoomed");
    zoomSurface.style.cursor = "crosshair";
    zoomImage.style.transformOrigin = "50% 50%";
    openModal("zoomModal");
  }
  document.querySelectorAll("[data-zoom]").forEach((button) => {
    button.addEventListener("click", () => openZoom(button.dataset.zoom, button.getAttribute("aria-label") || button.textContent.trim()));
  });
  document.querySelectorAll("[data-zoom-src]").forEach((button) => {
    button.addEventListener("click", () => openZoom(button.dataset.zoomSrc, button.getAttribute("aria-label") || "放大观察"));
  });
  let zoomPointer = null;
  function updateZoomOrigin(clientX, clientY) {
    const rect = zoomSurface.getBoundingClientRect();
    const x = clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
    const y = clamp(((clientY - rect.top) / rect.height) * 100, 0, 100);
    zoomImage.style.transformOrigin = `${x}% ${y}%`;
  }
  zoomSurface.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") {
      zoomSurface.classList.add("is-zoomed");
      updateZoomOrigin(event.clientX, event.clientY);
    }
  });
  zoomSurface.addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse" || event.pointerId === zoomPointer) {
      zoomSurface.classList.add("is-zoomed");
      updateZoomOrigin(event.clientX, event.clientY);
    }
  });
  zoomSurface.addEventListener("pointerdown", (event) => {
    zoomPointer = event.pointerId;
    zoomSurface.setPointerCapture(event.pointerId);
    zoomSurface.classList.add("is-zoomed");
    updateZoomOrigin(event.clientX, event.clientY);
    event.preventDefault();
  });
  zoomSurface.addEventListener("pointerup", (event) => {
    if (zoomPointer === event.pointerId) zoomPointer = null;
  });
  zoomSurface.addEventListener("pointercancel", () => {
    zoomPointer = null;
  });
  zoomSurface.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse") {
      zoomSurface.classList.remove("is-zoomed");
      zoomImage.style.transformOrigin = "50% 50%";
    }
  });

  // 11 Tarot-style text-free card backs and updated answers.
  const cardData = [
    {
      id: "dragon", name: "团龙纹", pinyin: "Tuán lóng wén", img: "assets/dragon_roundels.jpg",
      who: { zh: "皇帝", py: "Huángdì", it: "imperatore" },
      meaning: { zh: "皇权", py: "huángquán", it: "potere imperiale" },
      place: { zh: "胸前、两肩", py: "xiōngqián, liǎng jiān", it: "petto e spalle" }
    },
    {
      id: "crane", name: "仙鹤纹", pinyin: "Xiānhè wén", img: "assets/crane_badge.jpg",
      who: { zh: "文官", py: "wénguān", it: "funzionari civili" },
      meaning: { zh: "高尚、纯洁、长寿", py: "gāoshàng, chúnjié, chángshòu", it: "elevatezza morale, purezza, longevità" },
      place: { zh: "补子", py: "bǔzi", it: "distintivo di rango" }
    },
    {
      id: "qilin", name: "麒麟纹", pinyin: "Qílín wén", img: "assets/qilin_detail1.jpg",
      who: { zh: "武官", py: "wǔguān", it: "funzionari militari" },
      meaning: { zh: "吉祥、威武", py: "jíxiáng, wēiwǔ", it: "buon auspicio, forza" },
      place: { zh: "补子", py: "bǔzi", it: "distintivo di rango" }
    },
    {
      id: "cloud", name: "祥云纹", pinyin: "Xiángyún wén", img: "assets/cloud1.jpg",
      who: { zh: "民间男女", py: "mínjiān nánnǚ", it: "uomini e donne del popolo" },
      meaning: { zh: "好运多多、平平安安", py: "hǎoyùn duōduō, píngpíng’ān’ān", it: "auspicio, pace e serenità" },
      place: { zh: "衣身", py: "yīshēn", it: "corpo dell’abito" }
    },
    {
      id: "branch", name: "缠枝纹", pinyin: "Chánzhī wén", img: "assets/lotus_branch.jpg",
      who: { zh: "民间男女", py: "mínjiān nánnǚ", it: "uomini e donne del popolo" },
      meaning: { zh: "生命延续、福气不断", py: "shēngmìng yánxù, fúqi bùduàn", it: "vitalità, lunga vita e felicità" },
      place: { zh: "衣身", py: "yīshēn", it: "corpo dell’abito" }
    }
  ];
  const cardDeck = document.getElementById("cardDeck");
  const reshuffleCards = document.getElementById("reshuffleCards");
  const cardCompleted = new Set();
  let cardGameBuilt = false;

  function renderCards(order = cardData.map((item) => item.id)) {
    cardDeck.replaceChildren();
    cardCompleted.clear();
    reshuffleCards.hidden = true;
    order.forEach((id) => {
      const item = cardData.find((entry) => entry.id === id);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pattern-card";
      button.dataset.card = item.id;
      button.setAttribute("aria-label", "纹样卡");
      button.innerHTML = `
        <span class="card-inner">
          <span class="card-face card-back"></span>
          <span class="card-face card-front">
            <img src="${item.img}" alt="${item.name}" draggable="false">
            <span class="card-front-mark"></span>
          </span>
        </span>
      `;
      button.addEventListener("click", () => handleCardClick(button, item));
      cardDeck.appendChild(button);
    });
    cardGameBuilt = true;
  }
  function showCardAnswer(item) {
    const content = document.getElementById("cardAnswerContent");
    content.replaceChildren();
    const img = document.createElement("img");
    img.className = "answer-pattern";
    img.src = item.img;
    img.alt = item.name;
    const copy = document.createElement("div");
    copy.className = "answer-copy";
    const title = document.createElement("h2");
    title.className = "title";
    title.textContent = item.name;
    const pinyin = document.createElement("div");
    pinyin.className = "pinyin";
    pinyin.textContent = item.pinyin;
    copy.append(title, pinyin);
    [["给谁穿", item.who], ["寓意", item.meaning], ["穿在哪里", item.place]].forEach(([label, answer]) => {
      const row = document.createElement("div");
      row.className = "answer-row";
      const key = document.createElement("b");
      key.textContent = label;
      const value = document.createElement("span");
      const zh = document.createElement("b");
      zh.textContent = answer.zh;
      const py = document.createElement("small");
      py.textContent = answer.py;
      const it = document.createElement("em");
      it.textContent = answer.it;
      value.append(zh, py, it);
      row.append(key, value);
      copy.appendChild(row);
    });
    content.append(img, copy);
    openModal("cardAnswerModal");
  }
  function handleCardClick(button, item) {
    if (!button.classList.contains("is-flipped")) {
      button.classList.add("is-flipped");
      return;
    }
    if (!cardCompleted.has(item.id)) {
      cardCompleted.add(item.id);
      button.classList.add("is-complete");
      if (cardCompleted.size === cardData.length) reshuffleCards.hidden = false;
    }
    showCardAnswer(item);
  }
  function resetCardGameIfNeeded() {
    if (!cardGameBuilt) renderCards();
  }
  reshuffleCards.addEventListener("click", () => {
    renderCards(shuffleList(cardData.map((item) => item.id)));
  });

  // 12 Send home: a guide-like S-path page with click-to-verify answers.
  function resetSendHome() {
    document.querySelectorAll(".send-portal").forEach((portal) => portal.classList.remove("is-open"));
  }
  document.querySelectorAll(".send-portal").forEach((portal) => {
    portal.addEventListener("click", () => portal.classList.toggle("is-open"));
  });

  // 13 Design examples and live upload wall.
  const examples = [
    "我给妈妈设计了一条连衣裙。我在袖子上画了仙鹤纹，祝她健康、长寿。",
    "我给奶奶设计了一条连衣裙。裙子上有缠枝纹，祝她生活幸福、健康长寿。",
    "我给朋友做了一个包包。包上有祥云纹，祝他平安、顺利。",
    "我给爸爸做了一个包包。我选了麒麟纹，祝他吉祥如意、身体健康。",
    "我给弟弟设计了一件T恤。我画了团龙纹，想祝他勇敢、有力量。"
  ];
  const exampleContent = document.getElementById("exampleContent");
  const exampleCounter = document.getElementById("exampleCounter");
  let exampleIndex = 0;
  function renderExample() {
    exampleContent.replaceChildren();
    const quote = document.createElement("div");
    quote.className = "example-quote";
    quote.textContent = examples[exampleIndex];
    exampleContent.appendChild(quote);
    exampleCounter.textContent = `${exampleIndex + 1} / ${examples.length}`;
  }
  document.getElementById("openExamples").addEventListener("click", () => {
    exampleIndex = 0;
    renderExample();
    openModal("examplesModal");
  });
  document.getElementById("examplePrev").addEventListener("click", () => {
    exampleIndex = (exampleIndex - 1 + examples.length) % examples.length;
    renderExample();
  });
  document.getElementById("exampleNext").addEventListener("click", () => {
    exampleIndex = (exampleIndex + 1) % examples.length;
    renderExample();
  });

  const cameraInput = document.getElementById("cameraInput");
  const galleryInput = document.getElementById("galleryInput");
  const studentNameInput = document.getElementById("studentName");
  const workGallery = document.getElementById("workGallery");
  const workCount = document.getElementById("workCount");
  const liveStatus = document.getElementById("liveStatus");
  const openAllWorks = document.getElementById("openAllWorks");
  const openPhoneUpload = document.getElementById("openPhoneUpload");
  const allWorksGrid = document.getElementById("allWorksGrid");
  const phoneContent = document.getElementById("phoneContent");
  const clearWorksButton = document.getElementById("clearWorksButton");
  const LOCAL_WORKS_KEY = "motifMuseumWorks_v2";
  const workState = { items: [], serverMode: false, uploadInfo: null, eventSource: null, initialized: false };

  async function optimizeImage(file, maxSize = 1200, quality = 0.84) {
    if (!file || !file.type.startsWith("image/")) throw new Error("not image");
    let source;
    let width;
    let height;
    try {
      source = await createImageBitmap(file, { imageOrientation: "from-image" });
      width = source.width;
      height = source.height;
    } catch (_) {
      source = await new Promise((resolve, reject) => {
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
        img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("image load failed")); };
        img.src = url;
      });
      width = source.naturalWidth || source.width;
      height = source.naturalHeight || source.height;
    }
    const scale = Math.min(1, maxSize / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#f3eee4";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    if (source.close) source.close();
    return canvas.toDataURL("image/jpeg", quality);
  }
  function sortWorks() {
    workState.items.sort((a, b) => Number(b.ts) - Number(a.ts));
    if (workState.items.length > 120) workState.items.length = 120;
  }
  function addWork(item) {
    if (!item || !item.img) return;
    const existing = workState.items.findIndex((entry) => entry.id === item.id);
    if (existing >= 0) workState.items.splice(existing, 1);
    workState.items.unshift(item);
    sortWorks();
    if (!workState.serverMode) persistLocalWorks();
    renderWorks();
  }
  function createWorkCard(item, modal = false) {
    const figure = document.createElement("figure");
    figure.className = modal ? "all-work" : "work-card";
    const img = document.createElement("img");
    img.src = item.img;
    img.alt = `${item.name || "同学"}的纹样设计`;
    img.draggable = false;
    img.addEventListener("click", () => openZoom(item.img, img.alt));
    const caption = document.createElement("figcaption");
    caption.textContent = item.name || "同学";
    figure.append(img, caption);
    return figure;
  }
  function renderWorks() {
    workGallery.replaceChildren();
    workCount.textContent = `${workState.items.length} 件作品`;
    if (!workState.items.length) {
      const empty = document.createElement("div");
      empty.className = "empty-wall";
      empty.innerHTML = '<span class="empty-frame" aria-hidden="true"></span><b>等待第一件作品</b><small>La prima opera apparirà qui.</small>';
      workGallery.appendChild(empty);
    } else {
      workState.items.slice(0, 6).forEach((item) => workGallery.appendChild(createWorkCard(item, false)));
    }
    if (document.getElementById("worksModal").classList.contains("is-open")) renderAllWorks();
  }
  function renderAllWorks() {
    allWorksGrid.replaceChildren();
    if (!workState.items.length) {
      const empty = document.createElement("div");
      empty.className = "empty-wall";
      empty.style.minHeight = "360px";
      empty.innerHTML = "<b>还没有作品</b><small>Ancora nessuna opera.</small>";
      allWorksGrid.appendChild(empty);
      clearWorksButton.hidden = true;
      return;
    }
    clearWorksButton.hidden = false;
    workState.items.forEach((item) => allWorksGrid.appendChild(createWorkCard(item, true)));
  }
  function persistLocalWorks() {
    try { window.localStorage.setItem(LOCAL_WORKS_KEY, JSON.stringify(workState.items.slice(0, 16))); } catch (_) {}
  }
  function loadLocalWorks() {
    try {
      const saved = JSON.parse(window.localStorage.getItem(LOCAL_WORKS_KEY) || "[]");
      if (Array.isArray(saved)) {
        workState.items = saved.filter((item) => item && typeof item.img === "string" && item.img.startsWith("data:image/"));
        sortWorks();
      }
    } catch (_) { workState.items = []; }
  }
  async function handleFiles(fileList) {
    const files = Array.from(fileList || []).filter((file) => file.type.startsWith("image/"));
    if (!files.length) return;
    const baseName = studentNameInput.value.trim().slice(0, 20) || "同学";
    for (const file of files) {
      try {
        showToast("正在处理照片…", 800);
        const img = await optimizeImage(file);
        const item = { id: `w_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`, name: baseName, img, ts: Date.now(), local: !workState.serverMode };
        addWork(item);
        if (workState.serverMode) {
          const response = await fetch("/api/upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(item) });
          if (!response.ok) throw new Error("upload failed");
        }
      } catch (_) {
        showToast("照片上传失败", 2200);
      }
    }
    cameraInput.value = "";
    galleryInput.value = "";
  }
  cameraInput.addEventListener("change", () => handleFiles(cameraInput.files));
  galleryInput.addEventListener("change", () => handleFiles(galleryInput.files));
  function connectEventStream() {
    if (!workState.serverMode || !("EventSource" in window)) return;
    if (workState.eventSource) workState.eventSource.close();
    const source = new EventSource("/api/events");
    workState.eventSource = source;
    source.addEventListener("submission", (event) => {
      try { addWork(JSON.parse(event.data)); } catch (_) {}
    });
    source.addEventListener("cleared", () => { workState.items = []; renderWorks(); });
    source.onopen = () => { liveStatus.textContent = "课堂联机中"; liveStatus.classList.remove("is-offline"); };
    source.onerror = () => { liveStatus.textContent = "正在重连"; liveStatus.classList.add("is-offline"); };
  }
  async function initLiveWall() {
    if (workState.initialized) return;
    workState.initialized = true;
    try {
      const response = await fetch("/api/info", { cache: "no-store" });
      if (!response.ok) throw new Error("No server");
      const [info, submissionsResponse] = await Promise.all([response.json(), fetch("/api/submissions", { cache: "no-store" })]);
      workState.uploadInfo = info;
      workState.serverMode = true;
      if (submissionsResponse.ok) {
        const data = await submissionsResponse.json();
        if (Array.isArray(data.items)) {
          workState.items = data.items;
          sortWorks();
        }
      }
      liveStatus.textContent = "课堂联机中";
      liveStatus.classList.remove("is-offline");
      connectEventStream();
    } catch (_) {
      workState.serverMode = false;
      loadLocalWorks();
      liveStatus.textContent = "本地实时";
      liveStatus.classList.add("is-offline");
    }
    renderWorks();
  }
  function refreshDesignSlide() {
    initLiveWall().then(renderWorks).catch(() => renderWorks());
  }
  openAllWorks.addEventListener("click", () => { renderAllWorks(); openModal("worksModal"); });
  openPhoneUpload.addEventListener("click", () => {
    phoneContent.replaceChildren();
    if (workState.serverMode && workState.uploadInfo) {
      const intro = document.createElement("p");
      intro.textContent = "手机与教师电脑连接同一个 Wi-Fi，然后打开：";
      phoneContent.appendChild(intro);
      const urls = Array.isArray(workState.uploadInfo.urls) && workState.uploadInfo.urls.length ? workState.uploadInfo.urls : [`${window.location.origin}`];
      urls.forEach((url) => {
        const box = document.createElement("div");
        box.className = "phone-link-box";
        box.textContent = `${url}/upload.html`;
        phoneContent.appendChild(box);
      });
      const steps = document.createElement("ol");
      ["填写姓名（可不填）。", "拍照或选择照片。", "上传到作品墙。"];
      steps.innerHTML = "<li>填写姓名（可不填）。</li><li>拍照或选择照片。</li><li>上传到作品墙。</li>";
      phoneContent.appendChild(steps);
    } else {
      const title = document.createElement("p");
      title.textContent = "当前为单机离线模式，作品会在本机页面立即出现。";
      phoneContent.appendChild(title);
      const note = document.createElement("div");
      note.className = "phone-link-box";
      note.textContent = "多设备同步请启动 server.js，再打开页面显示的课堂地址。";
      phoneContent.appendChild(note);
    }
    openModal("phoneModal");
  });
  clearWorksButton.addEventListener("click", async () => {
    if (!window.confirm("确定清空所有学生作品吗？")) return;
    if (workState.serverMode) {
      try {
        const response = await fetch("/api/submissions", { method: "DELETE" });
        if (!response.ok) throw new Error("clear failed");
        workState.items = [];
        renderWorks();
      } catch (_) { showToast("清空失败"); }
    } else {
      workState.items = [];
      try { window.localStorage.removeItem(LOCAL_WORKS_KEY); } catch (_) {}
      renderWorks();
    }
  });

  document.querySelectorAll(".homework-card").forEach((card) => {
    card.addEventListener("click", () => {
      const active = card.classList.contains("is-picked");
      document.querySelectorAll(".homework-card").forEach((item) => item.classList.remove("is-picked"));
      if (!active) card.classList.add("is-picked");
    });
  });

  const initialSlide = parseInitialSlide();
  slides.forEach((slide) => slide.classList.remove("is-active"));
  goToSlide(initialSlide, { hash: false });
})();
