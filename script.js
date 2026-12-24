document.addEventListener("DOMContentLoaded", () => {
  // 1. 멀티 페이지 탭 전환 (해시 기반 라우팅)
  const pageViews = document.querySelectorAll(".page-view");
  const navLinks = document.querySelectorAll(".tabs a[data-nav]");
  const validPages = new Set([...pageViews].map((el) => el.dataset.page));

  function showPage(pageId, { updateHash = true } = {}) {
    const targetId = validPages.has(pageId) ? pageId : "home";

    pageViews.forEach((section) => {
      section.classList.toggle("active", section.dataset.page === targetId);
    });

    navLinks.forEach((link) => {
      const isCurrent = link.dataset.nav === targetId;
      link.classList.toggle("active", isCurrent);
      link.setAttribute("aria-selected", String(isCurrent));
      if (isCurrent) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    if (updateHash && window.location.hash !== `#${targetId}`) {
      history.pushState(null, "", `#${targetId}`);
    }

    window.scrollTo(0, 0);
  }

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const targetId = anchor.getAttribute("href").slice(1);
      if (validPages.has(targetId)) {
        e.preventDefault();
        showPage(targetId);
      }
    });
  });

  window.addEventListener("hashchange", () => {
    const hashId = window.location.hash.replace("#", "");
    showPage(hashId, { updateHash: false });
  });

  const initialHash = window.location.hash.replace("#", "");
  showPage(initialHash || "home", { updateHash: Boolean(initialHash) });

  // 2. 예배 안내 필터 탭
  const filterButtons = document.querySelectorAll(".tab-btn");
  const worshipItems = document.querySelectorAll(".worship-item");

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterButtons.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");

      const filter = btn.dataset.filter;
      worshipItems.forEach((item) => {
        const match = filter === "all" || item.dataset.category === filter;
        item.classList.toggle("hidden", !match);
      });
    });
  });

  // 3. 설교영상 검색, 예배 구분 필터, 펼치기/접기
  const vidSearch = document.getElementById("vidSearch");
  const vidFilterBtns = document.querySelectorAll(".vid-filter-btn");
  const vidSubfilters = document.getElementById("vidSubfilters");
  const vidSubBtns = document.querySelectorAll(".vid-sub-btn");
  const vidGrid = document.getElementById("vidGrid");
  const vidCount = document.getElementById("vidCount");
  const vidMoreWrap = document.getElementById("vidMoreWrap");
  const vidMoreBtn = document.getElementById("vidMoreBtn");
  const vidCollapseBtn = document.getElementById("vidCollapseBtn");

  const VIDEO_STEP = 15;
  let activeSvc = "all";
  let activeSub = "all";

  function getInitialLimit() {
    return 6;
  }

  let visibleLimit = getInitialLimit(activeSvc);

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderVideos() {
    if (!vidGrid) return;
    const allVideos = Array.isArray(window.SERMON_VIDEOS) ? window.SERMON_VIDEOS : [];
    const query = (vidSearch ? vidSearch.value : "").trim().toLowerCase();

    const filtered = allVideos.filter((item) => {
      const svcMatch = activeSvc === "all" || item.svc === activeSvc;
      const subMatch = activeSvc !== "특별예배" || activeSub === "all" || item.sub === activeSub;
      const searchText = `${item.title} ${item.ref} ${item.meta} ${item.sub || ""} ${item.search || ""}`.toLowerCase();
      const queryMatch = !query || searchText.includes(query);
      return svcMatch && subMatch && queryMatch;
    });

    const shown = filtered.slice(0, visibleLimit);

    if (shown.length === 0) {
      vidGrid.innerHTML = `<p class="vid-empty">검색 조건에 맞는 설교 영상이 없습니다.</p>`;
    } else {
      vidGrid.innerHTML = shown
        .map(
          (item) => `
        <a class="vid-card" href="https://www.youtube.com/watch?v=${escapeHtml(item.id)}" target="_blank" rel="noopener noreferrer">
          <div class="vid-thumb">
            <img src="https://i.ytimg.com/vi/${escapeHtml(item.id)}/maxresdefault.jpg?v=20261223" onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${escapeHtml(item.id)}/mqdefault.jpg?v=20261223';" alt="${escapeHtml(item.title)}" loading="lazy" />
            ${item.dur ? `<span class="vid-dur">${escapeHtml(item.dur)}</span>` : ""}
          </div>
          <div class="vid-body">
            <span class="vid-svc">${escapeHtml(item.sub ? `${item.svc} · ${item.sub}` : item.svc)}</span>
            <h3>${escapeHtml(item.title)}</h3>
            ${item.ref ? `<p class="vid-scripture">${escapeHtml(item.ref)}</p>` : ""}
            <p class="vid-meta">${escapeHtml(item.meta)}</p>
          </div>
        </a>`
        )
        .join("");
    }

    if (vidCount) {
      if (filtered.length === shown.length) {
        vidCount.textContent = `전체 ${filtered.length}편 표시 중`;
      } else {
        vidCount.textContent = `전체 ${filtered.length}편 중 ${shown.length}편 표시 중`;
      }
    }

    const initialLimit = getInitialLimit(activeSvc);
    const hasMore = shown.length < filtered.length;
    const canCollapse = shown.length > initialLimit;

    if (vidMoreWrap) {
      vidMoreWrap.classList.toggle("hidden", !hasMore && !canCollapse);
    }
    if (vidMoreBtn) {
      vidMoreBtn.classList.toggle("hidden", !hasMore);
      const remaining = filtered.length - shown.length;
      const nextBatch = Math.min(VIDEO_STEP, remaining);
      vidMoreBtn.textContent = `영상 더 보기 (+${nextBatch}편)`;
    }
    if (vidCollapseBtn) {
      vidCollapseBtn.classList.toggle("hidden", !canCollapse);
    }
  }

  vidFilterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      vidFilterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeSvc = btn.dataset.svc;
      activeSub = "all";
      if (vidSubfilters) {
        vidSubfilters.classList.toggle("hidden", activeSvc !== "특별예배");
      }
      vidSubBtns.forEach((b) => b.classList.toggle("active", b.dataset.sub === "all"));
      visibleLimit = getInitialLimit(activeSvc);
      renderVideos();
    });
  });

  vidSubBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      vidSubBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeSub = btn.dataset.sub;
      visibleLimit = getInitialLimit(activeSvc);
      renderVideos();
    });
  });

  if (vidSearch) {
    vidSearch.addEventListener("input", () => {
      visibleLimit = getInitialLimit(activeSvc);
      renderVideos();
    });
  }

  if (vidMoreBtn) {
    vidMoreBtn.addEventListener("click", () => {
      visibleLimit += VIDEO_STEP;
      renderVideos();
    });
  }

  if (vidCollapseBtn) {
    vidCollapseBtn.addEventListener("click", () => {
      visibleLimit = getInitialLimit(activeSvc);
      renderVideos();
      const videosSection = document.getElementById("videos");
      if (videosSection) videosSection.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  renderVideos();

  // 4. 주보 예배순서 / 성시교독 탭
  const orderTabs = document.querySelectorAll(".order-tab");
  const orderPanels = document.querySelectorAll(".order-panel");

  orderTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      orderTabs.forEach((t) => t.classList.remove("active"));
      orderPanels.forEach((p) => p.classList.remove("active"));

      tab.classList.add("active");
      const target = document.getElementById(`panel-${tab.dataset.order}`);
      if (target) target.classList.add("active");
    });
  });

  // 5. 설교 묵상 메모 자동 저장 (localStorage)
  const sermonMemo = document.getElementById("sermonMemo");
  const memoStatus = document.getElementById("memoStatus");
  const MEMO_KEY = "joyful_church_sermon_memo_20261225";

  if (sermonMemo) {
    const saved = localStorage.getItem(MEMO_KEY);
    if (saved) sermonMemo.value = saved;

    sermonMemo.addEventListener("input", () => {
      localStorage.setItem(MEMO_KEY, sermonMemo.value);
      if (memoStatus) {
        memoStatus.textContent = "묵상 메모가 저장되었습니다.";
        clearTimeout(sermonMemo._timer);
        sermonMemo._timer = setTimeout(() => {
          memoStatus.textContent = "";
        }, 2000);
      }
    });
  }

  // 6. 이번 주의 기도제목 체크리스트
  const prayerItems = document.querySelectorAll("#prayerList li");
  const prayerCounter = document.getElementById("prayerCounter");
  const PRAYER_KEY = "joyful_church_prayers_20261225";
  let prayedSet = new Set(JSON.parse(localStorage.getItem(PRAYER_KEY) || "[]"));

  function updatePrayerUI() {
    prayerItems.forEach((item) => {
      const id = item.dataset.prayer;
      item.classList.toggle("prayed", prayedSet.has(id));
    });
    if (prayerCounter) {
      prayerCounter.textContent = `${prayedSet.size} / ${prayerItems.length} 기도함`;
    }
  }

  prayerItems.forEach((item) => {
    item.addEventListener("click", () => {
      const id = item.dataset.prayer;
      if (prayedSet.has(id)) {
        prayedSet.delete(id);
      } else {
        prayedSet.add(id);
      }
      localStorage.setItem(PRAYER_KEY, JSON.stringify([...prayedSet]));
      updatePrayerUI();
    });
  });

  updatePrayerUI();

  // 7. 계좌번호 복사 & 토스트 알림
  const copyBtn = document.getElementById("copyAccountBtn");
  const accountEl = document.getElementById("accountNumber");
  const toastEl = document.getElementById("toast");

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastEl._timer);
    toastEl._timer = setTimeout(() => {
      toastEl.classList.remove("show");
    }, 2400);
  }

  if (copyBtn && accountEl) {
    copyBtn.addEventListener("click", async () => {
      const text = accountEl.textContent.trim();
      try {
        await navigator.clipboard.writeText(text);
        showToast("농협 계좌번호가 복사되었습니다.");
      } catch {
        const range = document.createRange();
        range.selectNodeContents(accountEl);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        document.execCommand("copy");
        sel.removeAllRanges();
        showToast("농협 계좌번호가 복사되었습니다.");
      }
    });
  }

  // 8. 새가족 방문 및 기도 신청 폼 (Web3Forms → 네이버 메일 전송)
  const newcomerForm = document.getElementById("newcomerForm");
  const newcomerSubmitBtn = document.getElementById("newcomerSubmitBtn");
  const formSuccess = document.getElementById("formSuccess");
  const formError = document.getElementById("formError");
  const WEB3FORMS_ACCESS_KEY = "ed1bf07e-93ce-48aa-9f2b-26178667a685";

  if (newcomerForm && formSuccess) {
    newcomerForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = (document.getElementById("visitorName")?.value || "").trim();
      const phone = (document.getElementById("visitorPhone")?.value || "").trim();
      const message = (document.getElementById("visitorMessage")?.value || "").trim();

      if (!name || !phone) return;

      formSuccess.classList.add("hidden");
      if (formError) formError.classList.add("hidden");
      if (newcomerSubmitBtn) {
        newcomerSubmitBtn.disabled = true;
        newcomerSubmitBtn.textContent = "전송 중...";
      }

      try {
        const res = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            access_key: WEB3FORMS_ACCESS_KEY,
            subject: `[기쁨이넘치는교회] 새가족 방문 · 기도 요청 — ${name}`,
            from_name: "기쁨이넘치는교회 홈페이지",
            성함: name,
            연락처: phone,
            "방문 예정일 또는 기도제목": message || "(입력 없음)",
          }),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          newcomerForm.reset();
          formSuccess.classList.remove("hidden");
          showToast("작성하신 기도제목/방문 희망 내용이 교회로 전달되었습니다.");
        } else {
          throw new Error(data.message || "전송 오류");
        }
      } catch {
        if (formError) formError.classList.remove("hidden");
        showToast("전송에 실패했습니다. 잠시 후 다시 시도해 주세요.");
      } finally {
        if (newcomerSubmitBtn) {
          newcomerSubmitBtn.disabled = false;
          newcomerSubmitBtn.textContent = "방문 및 기도 신청하기";
        }
      }
    });
  }

  // 9. 사진첩 연도 필터 및 라이트박스
  const photoFilterBtns = document.querySelectorAll(".photo-filter-btn");
  const photoYearGroups = document.querySelectorAll(".photo-year-group");

  photoFilterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      photoFilterBtns.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");

      const year = btn.dataset.year;
      photoYearGroups.forEach((group) => {
        const match = year === "all" || group.dataset.year === year;
        group.classList.toggle("hidden", !match);
      });
    });
  });

  const lightbox = document.getElementById("photoLightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const lightboxClose = document.getElementById("lightboxClose");

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.add("hidden");
    if (lightboxImg) lightboxImg.src = "";
    document.body.style.overflow = "";
  }

  document.querySelectorAll(".photo-item img").forEach((img) => {
    img.addEventListener("click", () => {
      if (!lightbox || !lightboxImg) return;
      lightboxImg.src = img.src;
      lightboxImg.alt = img.alt || "";
      if (lightboxCaption) lightboxCaption.textContent = img.alt || "";
      lightbox.classList.remove("hidden");
      document.body.style.overflow = "hidden";
    });
  });

  if (lightboxClose) {
    lightboxClose.addEventListener("click", closeLightbox);
  }
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lightbox && !lightbox.classList.contains("hidden")) {
      closeLightbox();
    }
  });
});
