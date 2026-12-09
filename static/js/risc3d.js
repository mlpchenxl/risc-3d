/* RISC-3D page behaviour: lazy video playback, result lightbox, synchronized
 * 5-room 3DGS-vs-Sim split-video slider, 4-step method explorer, bibtex copy.
 * Zero external dependencies.
 */
(function () {
  'use strict';

  /* ── play a grid video only while it is on screen ───────────────────────── */
  function lazyVideos() {
    var vids = document.querySelectorAll('video[data-lazy]');
    if (!('IntersectionObserver' in window)) {
      vids.forEach(function (v) { v.play().catch(function () {}); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) {
          if (!v.src && v.dataset.src) v.src = v.dataset.src;
          v.play().catch(function () {});
        } else {
          v.pause();
        }
      });
    }, {rootMargin: '200px 0px', threshold: 0.15});
    vids.forEach(function (v) { io.observe(v); });
  }

  /* ── click a result tile or Watch Video CTA to open lightbox ────────────── */
  function lightbox() {
    var box = document.getElementById('lightbox');
    if (!box) return;
    var vid = box.querySelector('video');

    function close() {
      box.classList.remove('open');
      vid.pause();
      vid.removeAttribute('src');
      vid.load();
    }

    document.addEventListener('click', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('[data-full]') : null;
      if (!el) return;
      e.preventDefault();
      var withAudio = el.dataset.audio === 'true';
      vid.muted = !withAudio;
      vid.loop = !withAudio;
      vid.src = el.dataset.full;
      box.classList.add('open');
      vid.play().catch(function () {});
    });

    box.addEventListener('click', function (e) {
      if (e.target === box || e.target.classList.contains('close')) close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
    });
  }

  /* ── before/after wipe (works for both .risc-slider and .risc-video-slider) */
  function sliders() {
    document.querySelectorAll('.risc-slider, .risc-video-slider').forEach(function (root) {
      var after = root.querySelector('.after');
      var handle = root.querySelector('.handle');
      if (!after || !handle) return;

      function setTo(clientX) {
        var r = root.getBoundingClientRect();
        if (!r.width) return;
        var pct = Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * 100;
        var clip = 'inset(0 ' + (100 - pct) + '% 0 0)';
        after.style.webkitClipPath = clip;
        after.style.clipPath = clip;
        handle.style.left = pct + '%';
      }

      var dragging = false;
      root.addEventListener('dragstart', function (e) {
        e.preventDefault();
      });
      root.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        dragging = true;
        if (root.setPointerCapture && e.pointerId != null) {
          try { root.setPointerCapture(e.pointerId); } catch (_) {}
        }
        setTo(e.clientX);
      });
      window.addEventListener('pointermove', function (e) {
        if (dragging) setTo(e.clientX);
      });
      function stopDrag() { dragging = false; }
      window.addEventListener('pointerup', stopDrag);
      window.addEventListener('pointercancel', stopDrag);
      root.addEventListener('lostpointercapture', stopDrag);
    });
  }

  /* ── 4-Step Interactive Method Stepper ──────────────────────────────────── */
  function methodStepper() {
    var root = document.getElementById('method-stepper');
    if (!root) return;
    var vid = document.getElementById('method-step-video');
    var titleEl = document.getElementById('method-step-title');
    var descEl = document.getElementById('method-step-desc');
    var tabs = Array.prototype.slice.call(root.querySelectorAll('.method-tab'));
    if (!vid || !tabs.length) return;

    var steps = {
      parsing: {
        src: 'static/videos/method_steps/step_1_parsing.mp4',
        poster: 'static/images/posters/step_1.jpg',
        title: 'Step 1 · Agentic Scene Parsing & Role Assignment',
        desc: 'Partitions the metric multi-room 3DGS capture via occupancy grids, samples surrounding camera views, segments object instances, and assigns each a physical role: rigid, articulated, or built-in.'
      },
      rigid: {
        src: 'static/videos/method_steps/step_2_rigid.mp4',
        poster: 'static/images/posters/step_2.jpg',
        title: 'Step 2 · Rigid Amodal Completion & Anisotropic Scaling',
        desc: 'Completes occluded rigid bodies from single views using a 3D generative model, rescales each mesh anisotropically to its measured 3DGS extents, and computes convex collision hulls.'
      },
      articulated: {
        src: 'static/videos/method_steps/step_3_articulated.mp4',
        poster: 'static/images/posters/step_3.jpg',
        title: 'Step 3 · Part-by-Part Articulated Reconstruction',
        desc: 'Reconstructs articulated appliances part by part at their measured scale with agent-authored kinematic trees, keeping hinge/slider joint anchors and motion limits collision-free by construction.'
      },
      builtin: {
        src: 'static/videos/method_steps/step_4_builtin.mp4',
        poster: 'static/images/posters/step_4.jpg',
        title: 'Step 4 · In-Place Built-in Cabinetry & Contact Assembly',
        desc: 'Detects wall-anchored cabinetry via elevation maps to rebuild doors and drawers directly in place, followed by support-aware contact resolution so 98.1% of bodies rest stably under gravity.'
      }
    };

    var inView = false;

    function selectStep(key) {
      var s = steps[key];
      if (!s) return;
      tabs.forEach(function (t) {
        var active = t.dataset.step === key;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      if (titleEl) titleEl.textContent = s.title;
      if (descEl) descEl.textContent = s.desc;
      vid.poster = s.poster;
      vid.src = s.src;
      vid.load();
      if (inView) vid.play().catch(function () {});
    }

    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        selectStep(t.dataset.step);
      });
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        if (inView) {
          if (!vid.getAttribute('src')) {
            selectStep('parsing');
          } else {
            vid.play().catch(function () {});
          }
        } else {
          vid.pause();
        }
      }, {rootMargin: '180px 0px', threshold: 0.15}).observe(root);
    } else {
      inView = true;
      selectStep('parsing');
    }
  }

  /* ── 5-Room Synchronized 3DGS vs. Simulatable Scene Split Comparison ────── */
  function roomComparison() {
    var root = document.getElementById('room-showcase');
    if (!root) return;
    var simVid = document.getElementById('room-vid-sim');
    var gsVid = document.getElementById('room-vid-gs');
    var titleEl = document.getElementById('room-info-title');
    var descEl = document.getElementById('room-info-desc');
    var playBtn = document.getElementById('room-play-toggle');
    var tabs = Array.prototype.slice.call(root.querySelectorAll('.room-tab'));
    if (!simVid || !gsVid || !tabs.length) return;

    var rooms = {
      a: {
        gs: 'static/videos/rooms/room_a_gs.mp4',
        sim: 'static/videos/rooms/room_a_sim.mp4',
        posterGs: 'static/images/posters/room_a_gs.jpg',
        posterSim: 'static/images/posters/room_a_sim.jpg',
        title: 'Room A',
        desc: 'Full-height multi-door built-in wardrobe, dining table, upholstered bench, and household objects · 24 s'
      },
      b: {
        gs: 'static/videos/rooms/room_b_gs.mp4',
        sim: 'static/videos/rooms/room_b_sim.mp4',
        posterGs: 'static/images/posters/room_b_gs.jpg',
        posterSim: 'static/images/posters/room_b_sim.jpg',
        title: 'Room B',
        desc: '161 bodies and 101 driven joints — TV wall cabinet, sideboard, L-shaped kitchen cabinetry, appliances, and bar stools · 32 s'
      },
      c: {
        gs: 'static/videos/rooms/room_c_gs.mp4',
        sim: 'static/videos/rooms/room_c_sim.mp4',
        posterGs: 'static/images/posters/room_c_gs.jpg',
        posterSim: 'static/images/posters/room_c_sim.jpg',
        title: 'Room C',
        desc: 'Hinged room entry door, built-in wall storage, mobile display stand, conference table, and swivel chairs · 28 s'
      },
      d: {
        gs: 'static/videos/rooms/room_d_gs.mp4',
        sim: 'static/videos/rooms/room_d_sim.mp4',
        posterGs: 'static/images/posters/room_d_gs.jpg',
        posterSim: 'static/images/posters/room_d_sim.jpg',
        title: 'Room D',
        desc: '14 hinged cabinet doors across dual wall runs reconstructed directly in place · 25 s'
      },
      e: {
        gs: 'static/videos/rooms/room_e_gs.mp4',
        sim: 'static/videos/rooms/room_e_sim.mp4',
        posterGs: 'static/images/posters/room_e_gs.jpg',
        posterSim: 'static/images/posters/room_e_sim.jpg',
        title: 'Room E',
        desc: 'Double-door refrigerator, vending machine, commercial water dispenser, sink cabinetry, and countertop objects · 22 s'
      }
    };

    var currentKey = 'b';
    var inView = false;
    var userPaused = false;
    var loaded = false;

    function updatePlayLabel() {
      if (!playBtn) return;
      playBtn.textContent = simVid.paused ? 'Play' : 'Pause';
    }

    function playBoth() {
      if (userPaused || !inView) return;
      Promise.all([
        simVid.play().catch(function () {}),
        gsVid.play().catch(function () {})
      ]).then(updatePlayLabel);
    }

    function pauseBoth() {
      simVid.pause();
      gsVid.pause();
      updatePlayLabel();
    }

    /* Keep the two identical-trajectory streams locked within ~2 frames */
    simVid.addEventListener('timeupdate', function () {
      if (gsVid.readyState >= 2 && Math.abs(gsVid.currentTime - simVid.currentTime) > 0.08) {
        try { gsVid.currentTime = simVid.currentTime; } catch (_) {}
      }
    });

    simVid.addEventListener('ended', function () {
      simVid.currentTime = 0;
      gsVid.currentTime = 0;
      playBoth();
    });

    function selectRoom(key) {
      var r = rooms[key];
      if (!r) return;
      currentKey = key;
      loaded = true;
      tabs.forEach(function (t) {
        var active = t.dataset.room === key;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      if (titleEl) titleEl.textContent = r.title;
      if (descEl) descEl.textContent = r.desc;

      pauseBoth();
      simVid.poster = r.posterSim;
      gsVid.poster = r.posterGs;
      simVid.src = r.sim;
      gsVid.src = r.gs;
      simVid.load();
      gsVid.load();

      var readyCount = 0;
      function onCanPlay() {
        readyCount += 1;
        if (readyCount >= 2) {
          try { gsVid.currentTime = 0; simVid.currentTime = 0; } catch (_) {}
          playBoth();
        }
      }
      simVid.addEventListener('canplay', onCanPlay, {once: true});
      gsVid.addEventListener('canplay', onCanPlay, {once: true});
    }

    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        userPaused = false;
        selectRoom(t.dataset.room);
      });
    });

    if (playBtn) {
      playBtn.addEventListener('click', function () {
        if (simVid.paused) {
          userPaused = false;
          if (!loaded) {
            selectRoom(currentKey);
          } else {
            playBoth();
          }
        } else {
          userPaused = true;
          pauseBoth();
        }
      });
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        if (inView) {
          if (!loaded) {
            selectRoom(currentKey);
          } else if (!userPaused) {
            playBoth();
          }
        } else {
          pauseBoth();
        }
      }, {rootMargin: '200px 0px', threshold: 0.15}).observe(root);
    } else {
      inView = true;
      selectRoom(currentKey);
    }
  }

  /* ── bibtex copy button ─────────────────────────────────────────────────── */
  function bibtex() {
    var btn = document.getElementById('copy-bibtex');
    var src = document.getElementById('bibtex-content');
    var label = document.getElementById('copy-label');
    if (!btn || !src || !label) return;
    btn.addEventListener('click', function () {
      navigator.clipboard.writeText(src.textContent).then(function () {
        btn.classList.add('copied');
        label.textContent = 'Copied!';
        setTimeout(function () {
          btn.classList.remove('copied');
          label.textContent = 'Copy';
        }, 1800);
      });
    });
  }

  /* ── hero background video playback sync & sticky nav scroll-spy ──────── */
  function heroVideoSync() {
    var video = document.getElementById('hero-video');
    if (!video) return;
    var reducedMotion = window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : {matches: false};
    var visible = true;

    function syncPlayback() {
      if (!reducedMotion.matches && visible && !document.hidden) {
        video.play().catch(function () {});
      } else {
        video.pause();
      }
    }

    document.addEventListener('visibilitychange', syncPlayback);
    if (reducedMotion.addEventListener) {
      reducedMotion.addEventListener('change', syncPlayback);
    }
    if ('IntersectionObserver' in window) {
      var heroEl = video.closest('.hero') || video;
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        syncPlayback();
      }).observe(heroEl);
    }
    syncPlayback();
  }

  function headerNavSpy() {
    var links = Array.prototype.slice.call(
      document.querySelectorAll('.header-nav a[href^="#"]')
    );
    if (!links.length || !('IntersectionObserver' in window)) return;
    var targets = links
      .map(function (a) {
        var id = a.getAttribute('href').slice(1);
        var el = document.getElementById(id);
        return el ? {link: a, el: el} : null;
      })
      .filter(Boolean);

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        targets.forEach(function (t) {
          t.link.classList.toggle('is-active', t.el === entry.target);
        });
      });
    }, {rootMargin: '-25% 0px -60% 0px', threshold: 0});

    targets.forEach(function (t) { io.observe(t.el); });
  }

  /* ── disable video download, PiP, remote playback & right-click ────────── */
  function lockVideo(v) {
    if (!v || v.tagName !== 'VIDEO') return;
    v.setAttribute('controlslist', 'nodownload noplaybackrate');
    v.setAttribute('disablepictureinpicture', '');
    v.setAttribute('disableremoteplayback', '');
    try { v.controlsList.add('nodownload', 'noplaybackrate'); } catch (_) {}
    v.disablePictureInPicture = true;
    v.disableRemotePlayback = true;
  }

  function protectVideos() {
    document.querySelectorAll('video').forEach(lockVideo);
    document.addEventListener('contextmenu', function (e) {
      if (e.target && e.target.closest && e.target.closest('video')) {
        e.preventDefault();
      }
    }, true);
    document.addEventListener('dragstart', function (e) {
      if (e.target && e.target.closest && e.target.closest('video')) {
        e.preventDefault();
      }
    }, true);
    if ('MutationObserver' in window) {
      new MutationObserver(function (mutations) {
        mutations.forEach(function (m) {
          m.addedNodes.forEach(function (node) {
            if (!node || node.nodeType !== 1) return;
            if (node.tagName === 'VIDEO') lockVideo(node);
            if (node.querySelectorAll) node.querySelectorAll('video').forEach(lockVideo);
          });
        });
      }).observe(document.documentElement || document.body, {childList: true, subtree: true});
    }
  }

  /* ── back to top ────────────────────────────────────────────────────────── */
  function scrollTop() {
    var btn = document.getElementById('scroll-top');
    if (!btn) return;
    btn.addEventListener('click', function () {
      window.scrollTo({top: 0, behavior: 'smooth'});
    });
    window.addEventListener('scroll', function () {
      btn.classList.toggle('visible', window.scrollY > 600);
    }, {passive: true});
  }

  /* ── Reconstructed Studio Asset Catalog (47 objects across 5 rooms) ─────── */
  function assetCatalog() {
    var root = document.getElementById('asset-catalog');
    var data = window.RISC3D_CATALOG;
    if (!root || !data) return;

    var grid = document.getElementById('catalog-grid');
    var moreWrap = document.getElementById('catalog-more-wrap');
    var moreBtn = document.getElementById('catalog-more-btn');
    var tabs = Array.prototype.slice.call(root.querySelectorAll('.catalog-tab'));
    if (!grid || !tabs.length) return;

    var INITIAL_LIMIT = 8;
    var activeCat = 'articulated';
    var expanded = false;
    var observer = null;

    tabs.forEach(function (t) {
      var c = t.querySelector('.catalog-count');
      if (c && data[t.dataset.cat]) c.textContent = data[t.dataset.cat].length;
    });

    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var v = entry.target;
          if (entry.isIntersecting) {
            if (!v.getAttribute('src') && v.dataset.src) {
              v.src = v.dataset.src;
            }
            v.play().catch(function () {});
          } else {
            v.pause();
          }
        });
      }, {rootMargin: '220px 0px', threshold: 0.1});
    }

    function catLabel(cat) {
      if (cat === 'articulated') return 'Articulated';
      if (cat === 'rigid') return 'Rigid';
      return 'Built-in';
    }

    function render() {
      var items = data[activeCat] || [];
      var visible = expanded ? items : items.slice(0, INITIAL_LIMIT);

      if (observer) observer.disconnect();
      grid.textContent = '';
      grid.dataset.cat = activeCat;

      tabs.forEach(function (t) {
        var isCurrent = t.dataset.cat === activeCat;
        t.classList.toggle('is-active', isCurrent);
        t.setAttribute('aria-selected', isCurrent ? 'true' : 'false');
      });

      visible.forEach(function (item) {
        var card = document.createElement('div');
        card.className = 'catalog-card';
        card.dataset.full = item.video;

        var media = document.createElement('div');
        media.className = 'catalog-media';

        var vid = document.createElement('video');
        vid.poster = item.poster;
        vid.muted = true;
        vid.loop = true;
        vid.playsInline = true;
        vid.preload = 'none';
        vid.dataset.src = item.video;
        lockVideo(vid);
        media.appendChild(vid);

        if (item.room) {
          var pill = document.createElement('span');
          pill.className = 'catalog-room-pill';
          pill.textContent = item.room;
          media.appendChild(pill);
        }

        card.appendChild(media);

        if (!item.hud) {
          var body = document.createElement('div');
          body.className = 'catalog-body';

          var title = document.createElement('div');
          title.className = 'catalog-title';
          title.textContent = item.label;
          body.appendChild(title);

          if (item.facts && item.facts.length) {
            var facts = document.createElement('div');
            facts.className = 'catalog-facts';
            item.facts.forEach(function (f) {
              var chip = document.createElement('span');
              chip.className = 'catalog-fact';
              chip.textContent = f;
              facts.appendChild(chip);
            });
            body.appendChild(facts);
          }
          card.appendChild(body);
        }

        grid.appendChild(card);

        if (observer) {
          observer.observe(vid);
        } else {
          vid.src = item.video;
          vid.play().catch(function () {});
        }
      });

      if (moreWrap && moreBtn) {
        if (items.length > INITIAL_LIMIT) {
          moreWrap.hidden = false;
          moreBtn.textContent = expanded
            ? 'Show fewer'
            : 'Show all ' + items.length + ' ' + catLabel(activeCat) + ' assets';
        } else {
          moreWrap.hidden = true;
        }
      }
    }

    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        if (t.dataset.cat === activeCat) return;
        activeCat = t.dataset.cat;
        expanded = false;
        render();
      });
    });

    if (moreBtn) {
      moreBtn.addEventListener('click', function () {
        expanded = !expanded;
        render();
      });
    }

    render();
  }

  document.addEventListener('DOMContentLoaded', function () {
    protectVideos();
    heroVideoSync();
    headerNavSpy();
    lazyVideos();
    lightbox();
    sliders();
    methodStepper();
    roomComparison();
    assetCatalog();
    bibtex();
    scrollTop();
  });
})();
