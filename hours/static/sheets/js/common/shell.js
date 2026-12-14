"use strict";
// ESFA page shell: theme toggle, drawer (mini on desktop, overlay on small screens), wave decorations.
// The theme and mini flags are applied before first paint by the inline script in partials/tk_head.html.
(function () {
	const html = document.documentElement;
	const desktop = window.matchMedia("(min-width: 992px)");

	function store(key, value) {
		try { localStorage.setItem(key, value); } catch (e) { /* private mode: not remembered */ }
	}

	// Wave bundle generator, ported verbatim from the design system (kit.waves_svg).
	function wavesSvg({ n = 14, width = 1200, height = 400, fit = "none", cls = "tk-hero-waves" } = {}) {
		const aspect = fit === "none" ? "none" : "xMidYMid slice";
		let paths = "";
		for (let i = 0; i < n; i++) {
			const t = i / Math.max(n - 1, 1);
			const y0 = height * (1 - .55 * t), c1 = height * (.1 + .8 * t), c2 = height * (1 - .75 * t), y3 = height * (.08 + .6 * t);
			paths += `<path d="M0 ${y0.toFixed(0)} C${(width * .32).toFixed(0)} ${c1.toFixed(0)} ${(width * .62).toFixed(0)} ${c2.toFixed(0)} ${width} ${y3.toFixed(0)}"/>`;
		}
		return `<svg class="${cls}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="${aspect}" aria-hidden="true">${paths}</svg>`;
	}

	function toggleTheme() {
		const dark = html.getAttribute("data-bs-theme") !== "dark";
		html.setAttribute("data-bs-theme", dark ? "dark" : "light");
		store("tk-theme", dark ? "dark" : "light");
	}

	function toggleDrawer() {
		const drawer = document.getElementById("tk-drawer");
		if (!drawer) return;
		if (desktop.matches) {
			store("tk-mini", html.classList.toggle("tk-mini") ? "1" : "0");
		} else {
			bootstrap.Offcanvas.getOrCreateInstance(drawer).toggle();
		}
	}

	document.addEventListener("click", (e) => {
		if (e.target.closest("[data-tk-theme-toggle]")) toggleTheme();
		if (e.target.closest("[data-tk-drawer-toggle]")) toggleDrawer();
	});
	document.addEventListener("keydown", (e) => {
		if (e.ctrlKey && e.shiftKey && e.code === "KeyS") {
			e.preventDefault();
			toggleDrawer();
		}
	});

	document.querySelectorAll("[data-tk-waves]").forEach((el) => {
		el.insertAdjacentHTML("afterbegin", wavesSvg(JSON.parse(el.dataset.tkWaves)));
	});
})();
