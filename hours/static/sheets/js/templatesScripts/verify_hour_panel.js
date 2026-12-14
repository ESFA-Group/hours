"use strict";
// CONSTANTS************************************************
const today = new JDate();
const currentYear = today.getFullYear();
const currentMonth = today.getMonth();
const VERIFY_HOURS_MODE = window.VERIFY_HOURS_MODE || "manager";
let approvalPayload = { sections: { currentQueue: [], managersApproved: [], other: [], unsubmitted: [], approved: [] }, labels: {} };
let selectedUserId = null;
let selectedRole = null;
let selectedDetail = null;

const AutoHourCol = 3;
const RestCol = 4;
const RemoteCol = 5;
const MissionCol = 6;
const ForgetCol = 7;
const TotalCol = 8;
const HIGHLIGHT_CELL_CLASSES = {
	[RemoteCol]: "cell-remote",
	[MissionCol]: "cell-mission",
	[ForgetCol]: "cell-forget",
};
const TotalCellLetter = "I";
// ********************************************************

function fillYears(year) {
	for (let i = window.START_YEAR; i <= year; i++) {
		$("#year").append($("<option>").text(i));
	}
}

let isLoadingVerificationData = false;
let latestLoadRequestId = 0;

function getApiPath(extraQuery = "") {
	const year = $("#year").val();
	const month = $("#month").val();
	const params = new URLSearchParams(extraQuery.startsWith("?") ? extraQuery.slice(1) : extraQuery);
	params.set("mode", VERIFY_HOURS_MODE);
	return `verify_hours/${year}/${month}?${params.toString()}`;
}

function flattenSections() {
	const sections = approvalPayload.sections || {};
	return [
		...(sections.currentQueue || []),
		...(sections.managersApproved || []),
		...(sections.other || []),
		...(sections.unsubmitted || []),
		...(sections.approved || []),
	];
}

async function loadData() {
	if (isLoadingVerificationData) return;

	isLoadingVerificationData = true;
	const requestId = ++latestLoadRequestId;

	try {
		await GlobalLoader.wrap(async () => {
			const response = await apiService.get(
				getApiPath(),
				{},
				{},
				"Fetching Verification Data"
			);

			if (!response.ok) return;
			if (requestId !== latestLoadRequestId) return;

			approvalPayload = response.data || { sections: { currentQueue: [], managersApproved: [], other: [], unsubmitted: [], approved: [] }, labels: {} };
			updateSectionLabels();
			updateStaffGroupDropdown();
			renderUserLists();

			clearSelectedUser();
		}, "Loading verification data...");
	} catch (error) {
		console.error("Error loading verification data:", error);
	} finally {
		isLoadingVerificationData = false;
	}
}

function updateSectionLabels() {
	const labels = approvalPayload.labels || {};
	$("#current-queue-title").text(labels.currentQueue || "Needs your approval");
	$("#managers-approved-title").text(labels.managersApproved || "Managers approved / ready for payment");
	$("#other-title").text(labels.other || "Other / not ready");
	$("#unsubmitted-title").text(labels.unsubmitted || "Unsubmitted");
	$("#approved-title").text(labels.approved || "Approved by you");
}

function renderWarnings(warnings) {
	const $c = $("#sheet-warnings");
	if (!$c.length) return;
	$c.empty();
	(warnings || []).forEach(w => {
		$c.append(`<div class="alert alert-warning py-2 mb-2">⚠️ ${w}</div>`);
	});
}

function clearSelectedUser() {
	SheetMobile.exitFocus();
	$("#sheet-focus-btn").addClass("d-none");
	if (typeof window.spreadTable === "object" && window.spreadTable) {
		window.spreadTable.destroy();
		window.spreadTable = null;
	}
	$("#spreadsheet").empty();
	renderWarnings([]);
	$("#no-user-selected").show();
	$("#selected-user-name").text("Select a person");
	$("#selected-user-status").empty();
	$("#selected-user-totals").empty();
	$("#comments-card").addClass("d-none");
	$("#verify-btn").prop("disabled", true).text("Verify");
	$("#reject-btn").prop("disabled", true).text("Reject");
	$("#force-submit-btn").addClass("d-none");
	$(".list-group-item").removeClass("active");
	selectedUserId = null;
	selectedRole = null;
	selectedDetail = null;
}

function updateStaffGroupDropdown() {
	const users = flattenSections();
	const groups = new Set(users.map(u => u.staffGroup).filter(g => g !== undefined && g !== null));
	const currentSelection = $("#staff_group").val() || "all";

	const $dropdown = $("#staff_group");
	$dropdown.empty();
	$dropdown.append(`<option value="all">All</option>`);

	[...groups].sort((a, b) => a - b).forEach(group => {
		$dropdown.append($("<option>").val(group).text(group));
	});

	const selectionExists = [...groups].some(g => String(g) === String(currentSelection));
	if (selectionExists || currentSelection === "all") {
		$dropdown.val(currentSelection);
	} else {
		$dropdown.val("all");
	}
}

function hhmm2minutes(str) {
	if (typeof str !== 'string' || !str.includes(":")) return 0;
	const [h, m] = str.split(":");
	return Number(h) * 60 + Number(m);
}

function minutes2hhmm(mins) {
	if (!mins || mins < 0) mins = 0;
	const h = Math.floor(mins / 60);
	const m = mins % 60;
	return `${h < 10 ? '0' : ''}${h}:${m < 10 ? '0' : ''}${m}`;
}

// Rest only offsets time worked that day: no effect on a day with no Auto Hours /
// Remote / Mission / Forget, and never below zero. Mirrors Sheet.row_minutes in
// sheets/models.py and rowMinutes() in hours.html -- keep the three in sync.
function calculateRowTotalMinutes(row) {
	let worked = 0;
	["Auto Hours", "Remote", "Mission", "Forget"].forEach(col => {
		worked += hhmm2minutes(row[col] || "00:00");
	});
	const rest = Math.min(hhmm2minutes(row["Rest"] || "00:00"), worked);
	return worked - rest;
}

function recalculateTableTotals(tableData, updateSpreadsheet = true) {
	if (!Array.isArray(tableData)) return { totalTime: 0, autoTime: 0, workedDaysCount: 0 };

	let totalTime = 0;
	let autoTime = 0;
	let workedDaysCount = 0;

	tableData.forEach((row, rowIndex) => {
		const totalM = calculateRowTotalMinutes(row);
		const newTotalStr = minutes2hhmm(totalM);

		row["Total"] = newTotalStr;
		totalTime += totalM;
		autoTime += hhmm2minutes(row["Auto Hours"] || "00:00");
		if (totalM) workedDaysCount += 1;

		if (updateSpreadsheet && window.spreadTable) {
			const currentTotal = window.spreadTable.getValueFromCoords(TotalCol, rowIndex);
			if (currentTotal !== newTotalStr) {
				window.spreadTable.setValueFromCoords(TotalCol, rowIndex, newTotalStr, true);
			}

			const cellElement = window.spreadTable.getCell(TotalCellLetter + (rowIndex + 1));
			if (cellElement) {
				cellElement.textContent = newTotalStr;
			}
		}
	});

	return { totalTime, autoTime, workedDaysCount };
}

function getTableProjects(tableData) {
	if (!tableData || tableData.length === 0) return [];
	const allHeaders = new Set(Object.keys(tableData[0]));
	const defaultHeaders = new Set([
		'Day',
		'WeekDay',
		'Attendance',
		'Auto Hours',
		'Rest',
		'Remote',
		'Mission',
		'Forget',
		'Total',
		'Hours',
		'Description',
		'Note Hours',
	]);
	const tableProjects = new Set([...allHeaders].filter(x => !defaultHeaders.has(x)));
	return [...tableProjects];
}

function constructTable(data) {
	data = Array.isArray(data) ? data : [];
	const columns = [
		{ type: 'text', title: 'Day', width: 50, readOnly: true },
		{ type: 'text', title: 'WeekDay', width: 80, readOnly: true },
		{ type: 'text', title: 'Attendance', width: 100, readOnly: true },
		{ type: 'numeric', title: 'Auto Hours', mask: 'hh:mm', width: 120, readOnly: true },
		{ type: 'numeric', title: 'Rest', mask: 'hh:mm', width: 120, readOnly: true },
		{ type: 'numeric', title: 'Remote', mask: 'hh:mm', width: 120, readOnly: true },
		{ type: 'numeric', title: 'Mission', mask: 'hh:mm', width: 120, readOnly: true },
		{ type: 'numeric', title: 'Forget', mask: 'hh:mm', width: 120, readOnly: true },
		{ type: 'numeric', title: 'Total', mask: 'hh:mm', width: 120, readOnly: true },
		{ type: 'textarea', title: 'Note Hours', width: 180, readOnly: true },
		{ type: 'textarea', title: 'Description', width: 200, readOnly: true },
	];

	if (data[0] && data[0]["Hours"] !== undefined) {
		columns.push({ type: 'numeric', title: 'Hours', mask: 'hh:mm', width: 120, readOnly: true });
	}

	const projects = getTableProjects(data);
	for (const prj of projects) {
		columns.push({
			type: 'numeric',
			title: prj,
			mask: '#,##0.00 %',
			width: 100,
			readOnly: true
		});
	}

	const orderedData = data.map(row => {
		const newRow = {};
		columns.forEach(col => {
			const title = col.title;
			newRow[title] = row[title] !== undefined ? row[title] : '';
		});
		return newRow;
	});

	if (typeof window.spreadTable === 'object' && window.spreadTable) {
		window.spreadTable.destroy();
	}

	$("#spreadsheet").empty();

	window.spreadTable = jspreadsheet(document.getElementById('spreadsheet'), {
		data: orderedData,
		columns: columns,
		allowInsertColumn: false,
		allowInsertRow: false,
		allowDeleteRow: false,
		allowRenameColumn: false,
		tableOverflow: true,
		tableHeight: SheetMobile.tableHeight("150vh"),
		tableWidth: "100%",
		updateTable: function (el, cell, x, y, source, value, id) {
			if (value == "Fri") cell.style.color = 'var(--tk-danger)';
			// Make non-zero Remote / Mission / Forget cells stand out.
			const highlightCls = HIGHLIGHT_CELL_CLASSES[x];
			if (highlightCls) {
				cell.classList.remove(...Object.values(HIGHLIGHT_CELL_CLASSES));
				if (hhmm2minutes(String(value ?? "")) > 0) cell.classList.add(highlightCls);
			}
		}
	});
	window.spreadTable.hideIndex();

	recalculateTableTotals(orderedData);

	const year = $("#year").val();
	const month = $("#month").val();

	EsfaPersianHolidays.getHolidays(year, month).then(holidays => {
		window.spreadTable.rows.forEach(row => {
			const dayColumn = 1;
			const weekDayColumn = 2;
			let day = Number(row.cells[dayColumn].textContent);

			if (holidays.includes(day)) {
				row.cells[weekDayColumn].style.color = 'var(--tk-danger)';
			}
		});
	}).catch(err => {
		console.warn("Could not fetch holidays:", err);
	});
}

function getRoleLabel(role) {
	if (role === "manager_level_1") return "Manager 1";
	if (role === "manager_level_2") return "Manager 2";
	if (role === "supreme") return "Supreme approval";
	return "";
}

// Compact per-sheet breakdown shown under the Auto/Total line on each list card.
// Zero-valued entries are dropped so a card only carries the numbers that matter.
const BREAKDOWN_CHIPS = [
	{ key: "remoteHours", label: "Remote", cls: "hour-chip-remote", title: "Remote hours" },
	{ key: "missionHours", label: "Mission", cls: "hour-chip-mission", title: "Mission hours" },
	{ key: "forgetHours", label: "Forget", cls: "hour-chip-forget", title: "Forgotten punches added" },
	{ key: "restHours", label: "Rest", cls: "hour-chip-rest", title: "Rest hours deducted (Rest on days with nothing worked is ignored)", sign: "-" },
];

// Only the supreme panel receives paymentTypeLabel from the API.
function getPaymentTypeChip(user) {
	if (!user.paymentTypeLabel) return "";
	return `<span class="hour-chip hour-chip-payment" title="Payment type">Payment<b>${user.paymentTypeLabel}</b></span>`;
}

function getHoursBreakdown(user) {
	const paymentChip = getPaymentTypeChip(user);
	const chips = BREAKDOWN_CHIPS
		.filter(chip => (user[chip.key] || 0) > 0)
		.map(chip => `<span class="hour-chip ${chip.cls}" title="${chip.title}">${chip.label}<b>${chip.sign || ''}${minutes2hhmm(user[chip.key])}</b></span>`)
		.join("");
	if (!chips) return `<div class="hour-chips text-muted">${paymentChip}<span class="hour-chip hour-chip-empty">No remote / rest / forget</span></div>`;
	return `<div class="hour-chips">${paymentChip}${chips}</div>`;
}

function getStatusIcons(user) {
	let statusIcons = '';
	if (user.isSubmitted) statusIcons += ' <span title="Submitted">☑️</span>';
	if (user.managerLevel1Verified) statusIcons += ' <span title="Manager 1 approved">✅ M1</span>';
	if (user.managerLevel2Verified) statusIcons += ' <span title="Manager 2 approved">✅ M2</span>';
	if (user.supremeVerified) statusIcons += ' <span title="Supreme approval">👑</span>';
	if (user.isFullyApproved) statusIcons += ' <span title="Fully approved">🏁</span>';
	return statusIcons;
}

function renderSelectedStatus(user) {
	const submitted = user.isSubmitted ? "✅ Submitted" : "⏳ Not submitted";
	const m1 = user.managerLevel1Verified ? "✅ Manager 1 approval" : "⏳ Manager 1 approval";
	const m2 = user.managerLevel2Verified ? "✅ Manager 2 approval" : "⏳ Manager 2 approval";
	const supreme = user.supremeVerified ? "👑 Supreme approval" : "⏳ Supreme approval";
	let rejected = user.rejectionReason ? `<span class="text-danger">Rejected: ${user.rejectionReason}</span>` : "";
	$("#selected-user-status").html(`${submitted} <span>${m1}</span> <span>${m2}</span> <span>${supreme}</span> ${rejected}`);
}

// Money chips come pre-computed from the API (same values as the payment page).
// Only the Addition 3 preview under the score inputs is estimated client-side.
const MONEY_CHIPS = [
	{ key: "wage", label: "Wage", title: "Hourly wage (R)" },
	{ key: "totalPayment", label: "Wage Pay", title: "Effective worked hours × wage + base payment" },
	{ key: "rewardBase", label: "Reward Base", title: "Reward base per worked hour (R)", supremeOnly: true },
	{ key: "addition3Reward", label: "Reward Pay", title: "Based on the Manager 2 performance score and total worked hours", supremeOnly: true },
];

function formatMoney(value) {
	return Number(value || 0).toLocaleString();
}

// Mirrors Sheet.compute_addition_3_reward(): addition2 * pct + reward_base * pct * hours.
// Returns null for a blank / invalid score.
function computeAddition3(rawValue) {
	if (!selectedDetail || String(rawValue ?? "").trim() === "") return null;
	const pct = Number(rawValue);
	if (!Number.isInteger(pct) || pct < 0 || pct > 100) return null;
	const p = pct / 100;
	return Math.round((selectedDetail.addition2 || 0) * p + (selectedDetail.rewardBase || 0) * p * (selectedDetail.rewardHours || 0));
}

// Live "what would Addition 3 be" line under each score input. Both managers see
// both; only Manager 2's score sets the real Addition 3.
function renderAddition3Preview() {
	const noBase = selectedDetail && !selectedDetail.rewardBase && !selectedDetail.addition2;
	[
		["#performance-m1", "#addition3-preview-m1", "Addition 3 at this score", ""],
		["#performance-m2", "#addition3-preview-m2", "Addition 3", ""],
	].forEach(([inputId, previewId, label, note]) => {
		const $preview = $(previewId);
		if (!$preview.length) return;
		if (noBase) {
			$preview.html(`${label}: <b>0</b> R <span class="text-warning">(no reward base set for this person)</span>`);
			return;
		}
		const amount = computeAddition3($(inputId).val());
		$preview.html(amount === null
			? `${label}: <b>—</b>`
			: `${label}: <b>${formatMoney(amount)}</b> R${note ? ` <span class="text-muted">(${note})</span>` : ""}`);
	});
}

function renderSelectedTotals(user) {
	const summary = `<span class="hour-chip hour-chip-total" title="Auto hours">Auto<b>${minutes2hhmm(user.autoHours || 0)}</b></span>`
		+ `<span class="hour-chip hour-chip-total" title="Total hours">Total<b>${minutes2hhmm(user.totalHours || 0)}</b></span>`;
	const breakdown = BREAKDOWN_CHIPS
		.map(chip => `<span class="hour-chip ${chip.cls}" title="${chip.title}">${chip.label}<b>${chip.sign || ''}${minutes2hhmm(user[chip.key] || 0)}</b></span>`)
		.join("");
	const money = MONEY_CHIPS
		.filter(chip => !chip.supremeOnly || window.VERIFY_HOURS_MODE === "supreme")
		.map(chip => `<span class="hour-chip hour-chip-money" title="${chip.title}">${chip.label}<b>${formatMoney(user[chip.key])}</b></span>`)
		.join("");
	$("#selected-user-totals").html(`<div class="hour-chips">${summary}${breakdown}${getPaymentTypeChip(user)}${money}</div>`);
}

function resolveActions(detail) {
	const p = detail.permissions || {};
	const candidates = [];
	if (selectedRole === "manager_level_1") {
		candidates.push([p.canVerifyManagerLevel1, "verify_manager_level_1", "Verify as manager 1"]);
		candidates.push([p.canRejectManagerLevel1, "reject_manager_level_1", "Reject as manager 1"]);
	} else if (selectedRole === "manager_level_2") {
		candidates.push([p.canVerifyManagerLevel2, "verify_manager_level_2", "Verify as manager 2"]);
		candidates.push([p.canRejectManagerLevel2, "reject_manager_level_2", "Reject as manager 2"]);
	} else if (selectedRole === "supreme") {
		candidates.push([p.canVerifySupreme, "verify_supreme", "Supreme approval"]);
		candidates.push([p.canRejectSupreme, "reject_supreme", "Supreme reject"]);
	} else {
		candidates.push([p.canVerifyManagerLevel1, "verify_manager_level_1", "Verify as manager 1"]);
		candidates.push([p.canVerifyManagerLevel2, "verify_manager_level_2", "Verify as manager 2"]);
		candidates.push([p.canVerifySupreme, "verify_supreme", "Supreme approval"]);
		candidates.push([p.canRejectManagerLevel1, "reject_manager_level_1", "Reject as manager 1"]);
		candidates.push([p.canRejectManagerLevel2, "reject_manager_level_2", "Reject as manager 2"]);
		candidates.push([p.canRejectSupreme, "reject_supreme", "Supreme reject"]);
	}

	const verify = candidates.find(([allowed, action]) => allowed && action.startsWith("verify"));
	const reject = candidates.find(([allowed, action]) => allowed && action.startsWith("reject"));
	return { verify, reject };
}

async function selectUser(userId, role) {
	selectedUserId = userId;
	selectedRole = role;

	$(".list-group-item").removeClass("active");
	$(`.user-item[data-id='${userId}'][data-role='${role}']`).addClass("active");

	try {
		await GlobalLoader.wrap(async () => {
			const response = await apiService.get(
				getApiPath(`?userId=${encodeURIComponent(userId)}&role=${encodeURIComponent(role || "")}`),
				{},
				{},
				"Fetching Sheet Data"
			);
			if (!response.ok) return;

			selectedDetail = response.data;
			$("#no-user-selected").hide();

			const warningIcon = selectedDetail.isWarning ? ' <span title="See warnings below">⚠️</span>' : '';
			$("#selected-user-name").html(`${selectedDetail.userName} <small class="text-muted">${getRoleLabel(role)}</small>${warningIcon}`);
			renderSelectedStatus(selectedDetail);
			renderSelectedTotals(selectedDetail);
			renderWarnings(selectedDetail.warnings);

			const actions = resolveActions(selectedDetail);
			if (actions.verify) {
				$("#verify-btn").prop("disabled", false).data("action", actions.verify[1]).text(actions.verify[2]);
			} else {
				$("#verify-btn").prop("disabled", true).data("action", "").text("Verify");
			}

			if (actions.reject) {
				$("#reject-btn").prop("disabled", false).data("action", actions.reject[1]).text(actions.reject[2]);
			} else {
				$("#reject-btn").prop("disabled", true).data("action", "").text("Reject");
			}

			// Only true for unsubmitted sheets in the supreme panel.
			$("#force-submit-btn").toggleClass("d-none", !(selectedDetail.permissions || {}).canForceSubmitSupreme);

			$("#comments-card").removeClass("d-none");
			$("#manager-level-1-comment")
				.val(selectedDetail.managerLevel1Comment || "")
				.prop("disabled", !(selectedDetail.permissions || {}).canEditManagerLevel1Comment);
			$("#manager-level-2-comment")
				.val(selectedDetail.managerLevel2Comment || "")
				.prop("disabled", !(selectedDetail.permissions || {}).canEditManagerLevel2Comment);
			$("#performance-m1")
				.val(selectedDetail.performanceM1 ?? "")
				.prop("disabled", !(selectedDetail.permissions || {}).canEditPerformanceM1);
			$("#performance-m2")
				.val(selectedDetail.performanceM2 ?? "")
				.prop("disabled", !(selectedDetail.permissions || {}).canEditPerformanceM2);
			renderAddition3Preview();
			renderReviewState(selectedDetail);

			constructTable(selectedDetail.sheetData);
			$("#sheet-focus-btn").removeClass("d-none");
			// Phones: the people lists stack above the sheet, so jump down to the picked person.
			if (SheetMobile.isNarrow() && !SheetMobile.isFocused())
				document.getElementById("verify-sheet-col").scrollIntoView({ block: "start" });
		}, "Loading sheet...");
	} catch (error) {
		console.error("Error loading selected user:", error);
	}
}

function renderUserLists() {
	const selectedGroup = $("#staff_group").val();
	const sections = approvalPayload.sections || { currentQueue: [], managersApproved: [], other: [], unsubmitted: [], approved: [] };

	const filterUsers = users => {
		if (selectedGroup === "all") return users || [];
		return (users || []).filter(u => String(u.staffGroup) === String(selectedGroup));
	};

	const renderList = (users, containerId, countId) => {
		const filteredUsers = filterUsers(users);
		$(`#${countId}`).text(filteredUsers.length);
		const $container = $(`#${containerId}`);
		$container.empty();

		if (filteredUsers.length === 0) {
			$container.append(`<li class="list-group-item text-muted text-center">No records</li>`);
			return;
		}

		filteredUsers.sort((a, b) => a.userName.localeCompare(b.userName)).forEach(user => {
			const hoursInfo = `<small class="hours-summary">Auto: <b>${minutes2hhmm(user.autoHours || 0)}</b> <span class="hours-sep">|</span> Total: <b>${minutes2hhmm(user.totalHours || 0)}</b></small>`;
			const breakdownInfo = getHoursBreakdown(user);
			const roleInfo = user.role ? `<small class="text-muted">${getRoleLabel(user.role)}</small>` : "";
			const rejectedInfo = user.rejectionReason ? `<small class="d-block text-danger">Rejected: ${user.rejectionReason}</small>` : "";
			const statusIcons = getStatusIcons(user);
			const warningClass = user.isWarning ? " list-group-item-warning" : "";
			const warningTitle = (user.warnings || []).join(" | ") || "Has warnings";
			const warningIcon = user.isWarning ? ` <span title="${warningTitle}">⚠️</span>` : '';

			const $item = $(`
                <li class="list-group-item list-group-item-action user-item${warningClass}" data-id="${user.userId}" data-role="${user.role}" style="cursor: pointer;">
                    <div class="d-flex justify-content-between align-items-center">
                        <span class="fw-bold">${user.userName}${warningIcon}</span>
                        <div>${statusIcons}</div>
                    </div>
                    <div class="d-flex justify-content-between align-items-baseline">
                        ${hoursInfo}
                        ${roleInfo}
                    </div>
                    ${breakdownInfo}
                    ${rejectedInfo}
                </li>
            `);

			$item.click(() => selectUser(user.userId, user.role));
			$container.append($item);
		});
	};

	renderList(sections.currentQueue, "current-queue-list", "current-queue-count");
	// Only the supreme panel has this section; jQuery no-ops on the missing elements elsewhere.
	renderList(sections.managersApproved, "managers-approved-list", "managers-approved-count");
	renderList(sections.other, "other-list", "other-count");
	renderList(sections.unsubmitted, "unsubmitted-list", "unsubmitted-count");
	renderList(sections.approved, "approved-list", "approved-count");

	if (selectedUserId && selectedRole) {
		$(`.user-item[data-id='${selectedUserId}'][data-role='${selectedRole}']`).addClass("active");
	}
}

let isUpdatingVerification = false;

// Each manager's notes + score are submitted once; only the supreme panel can
// edit them afterwards or reject them back to the manager.
const REVIEW_FIELD_KEYS = ["managerLevel1Comment", "performanceM1", "managerLevel2Comment", "performanceM2"];

function renderReviewState(detail) {
	const p = detail.permissions || {};
	const review = detail.review || {};
	[1, 2].forEach(level => {
		const state = review[`managerLevel${level}`] || {};
		const text = state.locked
			? `🔒 Manager ${level} submitted${state.submittedAt ? ` on ${state.submittedAt}` : ""}`
			: `✏️ Manager ${level} has not submitted yet`;
		$(`#review-status-m${level}`).text(text).toggleClass("text-success", !!state.locked).toggleClass("text-muted", !state.locked);
		$(`#reject-review-m${level}-btn`).toggleClass("d-none", !p[`canRejectReviewM${level}`]);
	});

	// Last editor of each field (only sent to the supreme panel).
	const audit = detail.reviewAudit;
	REVIEW_FIELD_KEYS.forEach(key => {
		const entry = audit && audit[key];
		let text = "";
		if (audit) text = entry && entry.by ? `Last modified by ${entry.by}${entry.at ? ` · ${entry.at}` : ""}` : "Not modified yet";
		$(`#audit-${key}`).text(text);
	});

	const canEditAny = p.canEditManagerLevel1Comment || p.canEditManagerLevel2Comment || p.canEditPerformanceM1 || p.canEditPerformanceM2;
	$("#save-comments-btn").prop("disabled", !canEditAny);
}

async function rejectReview(level) {
	if (!selectedUserId || isUpdatingVerification) return;
	const name = (selectedDetail && selectedDetail.userName) || "this person";
	if (!window.confirm(`Reject manager ${level} notes & performance for ${name}? Manager ${level} will be able to edit and submit them again.`)) return;
	isUpdatingVerification = true;
	try {
		await GlobalLoader.wrap(async () => {
			const response = await apiService.post(getApiPath(), {
				userId: selectedUserId,
				action: `reject_review_m${level}`,
			}, {}, "Rejecting Notes & Performance");
			if (!response.ok) return;
			jSuites.notification({
				name: "Success",
				title: "Rejected",
				message: `Manager ${level} can now edit notes & performance again.`,
				timeout: 3000,
			});
			await selectUser(selectedUserId, selectedRole);
		}, "Rejecting...");
	} catch (error) {
		console.error("Error rejecting review:", error);
	} finally {
		isUpdatingVerification = false;
	}
}

function getCommentPayload() {
	const payload = {};
	if (!$("#manager-level-1-comment").prop("disabled")) {
		payload.managerLevel1Comment = $("#manager-level-1-comment").val();
	}
	if (!$("#manager-level-2-comment").prop("disabled")) {
		payload.managerLevel2Comment = $("#manager-level-2-comment").val();
	}
	// Blank clears the rating (null). The server re-validates; this check only
	// saves a round trip. Returns null when a value is invalid.
	for (const [inputId, key, label] of [
		["#performance-m1", "performanceM1", "Manager 1 performance score"],
		["#performance-m2", "performanceM2", "Manager 2 performance score"],
	]) {
		const $input = $(inputId);
		if ($input.prop("disabled")) continue;
		const raw = String($input.val()).trim();
		if (raw === "") {
			payload[key] = null;
			continue;
		}
		const value = Number(raw);
		if (!Number.isInteger(value) || value < 0 || value > 100) {
			jSuites.notification({
				error: 1,
				name: "Error",
				title: "Invalid percentage",
				message: `${label} must be a whole number from 0 to 100.`,
				timeout: 4000,
			});
			return null;
		}
		payload[key] = value;
	}
	return payload;
}

async function postSheetAction(action) {
	if (!selectedUserId || isUpdatingVerification || !action) return;

	let reason = "";
	if (action.startsWith("reject")) {
		const input = window.prompt("Enter rejection reason (optional):", "");
		if (input === null) return;
		reason = input;
	}

	if (action === "force_submit_supreme") {
		const name = (selectedDetail && selectedDetail.userName) || "this person";
		if (!window.confirm(`Force submit and supreme-approve the sheet of ${name}? The employee never submitted it and the usual submit checks are skipped.`)) return;
	}

	// A manager's review is a one-time submission, so it only rides along with
	// verify (in the supreme panel edits are free and go with any action).
	const sendReview = VERIFY_HOURS_MODE === "supreme" || action.startsWith("verify");
	const commentPayload = sendReview ? getCommentPayload() : {};
	if (!commentPayload) return;

	// Managers must give their performance score before verifying (the server
	// enforces this too). A disabled input means this user cannot rate.
	const scoreInput = { verify_manager_level_1: "#performance-m1", verify_manager_level_2: "#performance-m2" }[action];
	if (scoreInput && !$(scoreInput).prop("disabled") && String($(scoreInput).val()).trim() === "") {
		jSuites.notification({
			error: 1,
			name: "Error",
			title: "Performance score required",
			message: "Enter your performance score (0 - 100) before verifying.",
			timeout: 4000,
		});
		$(scoreInput).trigger("focus");
		return;
	}

	isUpdatingVerification = true;
	const userIdBeforeRefresh = selectedUserId;
	const roleBeforeRefresh = selectedRole;

	try {
		await GlobalLoader.wrap(async () => {
			const response = await apiService.post(getApiPath(), {
				userId: selectedUserId,
				action: action,
				reason: reason,
				...commentPayload,
			}, {}, "Updating Verification Status");

			if (!response.ok) return;

			jSuites.notification({
				name: "Success",
				title: "Status updated",
				message: "The action was completed successfully.",
				timeout: 3000,
			});

			await loadData();

			const stillVisible = flattenSections().some(user =>
				String(user.userId) === String(userIdBeforeRefresh) && user.role === roleBeforeRefresh
			);
			if (stillVisible) {
				await selectUser(userIdBeforeRefresh, roleBeforeRefresh);
			}
		}, "Updating verification status...");
	} catch (error) {
		console.error("Error setting verification status:", error);
	} finally {
		isUpdatingVerification = false;
	}
}

async function saveComments() {
	if (!selectedUserId || isUpdatingVerification) return;
	const commentPayload = getCommentPayload();
	if (!commentPayload) return;
	if (VERIFY_HOURS_MODE !== "supreme"
		&& !window.confirm("Notes & performance can be submitted only once. After this you cannot change them. Submit now?")) return;
	isUpdatingVerification = true;

	try {
		await GlobalLoader.wrap(async () => {
			const response = await apiService.post(getApiPath(), {
				userId: selectedUserId,
				action: "save_comments",
				...commentPayload,
			}, {}, "Saving Comments");

			if (!response.ok) return;
			jSuites.notification({
				name: "Success",
				title: "Saved",
				message: "Notes and performance were saved.",
				timeout: 3000,
			});
			// Re-fetch so Reward Pay shows the server-recalculated reward.
			await selectUser(selectedUserId, selectedRole);
		}, "Saving...");
	} catch (error) {
		console.error("Error saving comments:", error);
	} finally {
		isUpdatingVerification = false;
	}
}

$("document").ready(async function () {
	SheetMobile.initFocusMode(document.getElementById("verify-sheet-col"),
		document.getElementById("sheet-focus-btn"));
	fillYears(currentYear);
	$("#month").val(currentMonth);
	$("#year").val(currentYear);

	await loadData();

	$("#year, #month").on("change", async function () {
		await loadData();
	});

	$("#staff_group").on("change", function () {
		renderUserLists();
		clearSelectedUser();
	});

	$("#verify-btn").click(() => postSheetAction($("#verify-btn").data("action")));
	$("#reject-btn").click(() => postSheetAction($("#reject-btn").data("action")));
	$("#force-submit-btn").click(() => postSheetAction("force_submit_supreme"));
	$("#save-comments-btn").click(saveComments);
	$("#performance-m1, #performance-m2").on("input", renderAddition3Preview);
	$("#reject-review-m1-btn").click(() => rejectReview(1));
	$("#reject-review-m2-btn").click(() => rejectReview(2));
});
