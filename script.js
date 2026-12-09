// === CONFIG ===
const API = {
    next: "https://api.jolpi.ca/ergast/f1/current/next.json",
    season: "https://api.jolpi.ca/ergast/f1/current.json",
    flag: "https://raw.githubusercontent.com/adm410/Sports-Flags/main/track.json",
    drivers: (year) => `https://api.jolpi.ca/ergast/f1/${year}/driverstandings.json`,
    constructors: (year) => `https://api.jolpi.ca/ergast/f1/${year}/constructorstandings.json`,
    schedule: (year) => `https://api.jolpi.ca/ergast/f1/${year}.json`,
};

// === DOM Elements ===
const els = {
    yearPicker: () => document.getElementById("yearPicker"),
    calIcon: () => document.getElementById("calIcon"),
    raceNameBtn: () => document.getElementById("race-details-name"),
    raceDetails: () => document.getElementById("race-details"),
    raceTrack: () => document.getElementById("race-details-track"),
    raceVenue: () => document.getElementById("race-details-venue"),
    raceRound: () => document.getElementById("race-round"),
    trackLaps: () => document.getElementById("track-laps"),
    trackLength: () => document.getElementById("track-length"),
    trackDistance: () => document.getElementById("track-distance"),
    driverYear: () => document.getElementById("driver-year"),
    driverTotal: () => document.getElementById("driver-total"),
    driverTbody: () => document.querySelector("#driver-table tbody"),
    driverError: () => document.getElementById("driverError"),
    constructorYear: () => document.getElementById("constructor-year"),
    constructorTotal: () => document.getElementById("constructor-total"),
    constructorTbody: () => document.querySelector("#constructor-table tbody"),
    constructorError: () => document.getElementById("constructorError"),
    calendarYear: () => document.getElementById("calendar-year"),
    calendarTotal: () => document.getElementById("calendar-total"),
    calendarTbody: () => document.querySelector("#calendar-table tbody"),
    calendarError: () => document.getElementById("calendarError"),
};

// === UTILS ===
const LOCALE = "en-IN";
let currentYear = new Date().getFullYear();
let copyData = {};
let defaultDocumentName = 'Formula Dashboard';

const formatDate = (dateStr, timeStr, fallback = "Not Available", includeYear = true) => {
    if (!dateStr) return fallback;
    const date = new Date(`${dateStr}T${timeStr || "00:00:00"}`);
    const opts = {
        weekday: "long", day: "numeric", month: "long",
        hour: "numeric", minute: "numeric", hour12: true,
    };
    if (includeYear) opts.year = "numeric";
    return date.toLocaleString(LOCALE, opts).replace(/,/g, "");
};

const formatRelativeDate = (dateStr, timeStr, fallback = "Not Available") => {
    if (!dateStr) return fallback;
    const hasTime = Boolean(timeStr);
    const target = new Date(`${dateStr}T${timeStr || "00:00:00"}`);
    if (isNaN(target.getTime())) return fallback;

    const now = new Date();
    const diffMs = target.getTime() - now.getTime();
    const isFuture = diffMs > 0;
    const absDiffMs = Math.abs(diffMs);
    const diffMin = Math.round(absDiffMs / (1000 * 60));
    const diffHours = Math.round(absDiffMs / (1000 * 60 * 60));

    const timeFormatted = hasTime
        ? target.toLocaleTimeString(LOCALE, {
            hour: "numeric",
            minute: "numeric",
            hour12: true,
        }).replace(/,/g, "")
        : "";

    const midnightNow = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const midnightTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate());
    const calDaysDiff = Math.round((midnightTarget.getTime() - midnightNow.getTime()) / (1000 * 60 * 60 * 24));
    const absDays = Math.abs(calDaysDiff);

    let res = "";
    if (isFuture) {
        if (hasTime && diffMin < 1) res = "Starting now";
        else if (hasTime && diffMin < 60) res = diffMin === 1 ? "in 1 min" : `in ${diffMin} mins`;
        else if (hasTime && diffHours < 24 && calDaysDiff === 0) res = diffHours === 1 ? "in 1 hour" : `in ${diffHours} hours`;
        else if (calDaysDiff === 0) res = hasTime ? `Today at ${timeFormatted}` : "Today";
        else if (calDaysDiff === 1) res = hasTime ? `Tomorrow at ${timeFormatted}` : "Tomorrow";
        else if (calDaysDiff >= 2 && calDaysDiff < 7) res = hasTime ? `in ${calDaysDiff} days at ${timeFormatted}` : `in ${calDaysDiff} days`;
        else if (calDaysDiff >= 7 && calDaysDiff < 30) {
            const weeks = Math.max(1, Math.round(calDaysDiff / 7));
            res = weeks === 1 ? "in 1 week" : `in ${weeks} weeks`;
        } else if (calDaysDiff >= 30 && calDaysDiff < 365) {
            const months = Math.max(1, Math.round(calDaysDiff / 30.44));
            res = months === 1 ? "in 1 month" : `in ${months} months`;
        } else {
            const years = Math.max(1, Math.round(calDaysDiff / 365.25));
            res = years === 1 ? "in 1 year" : `in ${years} years`;
        }
    } else {
        if (hasTime && diffMin < 1) res = "Just now";
        else if (hasTime && diffMin < 60) res = diffMin === 1 ? "1 min ago" : `${diffMin} mins ago`;
        else if (hasTime && diffHours < 24 && calDaysDiff === 0) res = diffHours === 1 ? "1 hour ago" : `${diffHours} hours ago`;
        else if (calDaysDiff === 0) res = hasTime ? `Today ${timeFormatted}` : "Today";
        else if (calDaysDiff === -1) res = hasTime ? `Yesterday ${timeFormatted}` : "Yesterday";
        else if (absDays >= 2 && absDays < 7) res = absDays === 1 ? "1 day ago" : `${absDays} days ago`;
        else if (absDays >= 7 && absDays < 30) {
            const weeks = Math.max(1, Math.round(absDays / 7));
            res = weeks === 1 ? "a week ago" : `${weeks} weeks ago`;
        } else if (absDays >= 30 && absDays < 365) {
            const months = Math.max(1, Math.round(absDays / 30.44));
            res = months === 1 ? "a month ago" : `${months} months ago`;
        } else {
            const years = Math.max(1, Math.round(absDays / 365.25));
            res = years === 1 ? "a year ago" : `${years} years ago`;
        }
    }
    return res.replace(/,/g, "");
};

const showLoading = (tbody, colSpan = 6) => {
    const table = tbody.closest("table");
    table?.setAttribute("aria-busy", "true");
    tbody.innerHTML = `
        <tr class="table-loading-row">
            <td colspan="${colSpan}">
                <div class="table-loading-spinner">
                    <i class="ti ti-loader-2"></i>
                </div>
            </td>
        </tr>
    `;
};

const hideLoading = (table) => {
    table?.removeAttribute("aria-busy");
};

const showError = (el, msg) => { el.style.display = "block"; el.textContent = msg; };
const hideError = (el) => { el.style.display = "none"; };

const apiCache = {};
const fetchJSON = async (url) => {
    if (apiCache[url]) return apiCache[url];
    const jolpiUrl = url.includes("ergast.com") ? url.replace("ergast.com", "api.jolpi.ca/ergast") : url;
    const res = await fetch(jolpiUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status} - ${jolpiUrl}`);
    const data = await res.json();
    apiCache[url] = data;
    return data;
};

// === GAP MODE ===
let gapMode = 'adjacent'; // 'adjacent' or 'leader'

window.toggleGapMode = function () {
    gapMode = gapMode === 'adjacent' ? 'leader' : 'adjacent';
    const year = parseInt(els.yearPicker().value, 10) || currentYear;

    const fadingElements = document.querySelectorAll(
        '#driver-table thead, #constructor-table thead, #driver-table tbody, #constructor-table tbody, .gap-text, .points-text'
    );
    fadingElements.forEach(el => el.style.opacity = '0');

    setTimeout(async () => {
        document.querySelectorAll('.gap-text').forEach(el => {
            el.textContent = gapMode === 'adjacent' ? 'Interval' : 'Delta';
        });

        document.querySelectorAll('.points-text').forEach(el => {
            el.textContent = gapMode === 'adjacent' ? 'Points' : 'Delta';
        });

        await Promise.all([
            loadStandings("driver", year),
            loadStandings("constructor", year)
        ]);

        fadingElements.forEach(el => el.style.opacity = '1');
    }, 200);
};

// === NEXT RACE VISIBILITY ===
let hasNextRace = true;

/**
 * Returns true when the next race API JSON includes race details.
 */
function hasNextRaceDetails(nextData) {
    const races = nextData?.MRData?.RaceTable?.Races;
    if (!Array.isArray(races) || races.length === 0) return false;
    const race = races[0];
    return Boolean(race && race.raceName && race.date && race.Circuit);
}

/**
 * Checks the next race API JSON and hides the next section and menubar
 * buttons when no race details are present.
 */
function syncNextRaceVisibility(nextData) {
    hasNextRace = hasNextRaceDetails(nextData);
    const selectedYear = parseInt(els.yearPicker()?.value, 10) || currentYear;
    toggleNextRaceVisibility(selectedYear);
    return hasNextRace;
}

function toggleNextRaceVisibility(year) {
    const nextSection = document.getElementById("next");
    const nextMenuSection = document.getElementById("raceBtn");
    const nextMenuMobileSection = document.getElementById("raceBtnMobile");
    const showNext = year === currentYear && hasNextRace;
    if (nextSection) nextSection.style.display = showNext ? "block" : "none";
    if (nextMenuSection) nextMenuSection.style.display = showNext ? "block" : "none";
    if (nextMenuMobileSection) nextMenuMobileSection.style.display = showNext ? "block" : "none";
    if (typeof updateActiveNav === "function") updateActiveNav();
}

// === COPY TEXT ===
let copyTimeout = null;
async function copyText() {
    const raceNameBtn = els.raceNameBtn();
    if (raceNameBtn.classList.contains("past-race")) return;
    const text = `${copyData.raceName}\n\n${copyData.p1}\n${copyData.p2}\n\n${copyData.p3}\n${copyData.quali}\n\n${copyData.race}`;

    try {
        await navigator.clipboard.writeText(text);
        raceNameBtn.classList.remove("failed");
        raceNameBtn.classList.add("copied");
        if (copyTimeout) clearTimeout(copyTimeout);
        copyTimeout = setTimeout(() => {
            raceNameBtn.classList.remove("copied");
        }, 2200);
    } catch {
        raceNameBtn.classList.remove("copied");
        raceNameBtn.classList.add("failed");
        if (copyTimeout) clearTimeout(copyTimeout);
        copyTimeout = setTimeout(() => {
            raceNameBtn.classList.remove("failed");
        }, 2200);
    }
}

// === NEXT RACE ===
async function loadNextRace() {
    try {
        const [nextData, seasonData, flagData] = await Promise.all([
            fetchJSON(API.next),
            fetchJSON(API.season),
            fetchJSON(API.flag)
        ]);

        if (!syncNextRaceVisibility(nextData)) return;

        const race = nextData.MRData.RaceTable.Races[0];
        const now = Date.now();

        const flagIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" class="icon icon-tabler icons-tabler-filled icon-tabler-flag-2" style="color: var(--accent);margin-right:6px;"><path stroke="none" d="M0 0h24v24H0z" fill="none" /><path d="M19 4a1 1 0 0 1 .993 .883l.007 .117v9a1 1 0 0 1 -.883 .993l-.117 .007h-13v6a1 1 0 0 1 -.883 .993l-.117 .007a1 1 0 0 1 -.993 -.883l-.007 -.117v-16a1 1 0 0 1 .883 -.993l.117 -.007h14z" /></svg>`;
        const stopwatchIcon = `<i class="ti ti-stopwatch" style="color: var(--accent);margin-right:6px;"></i>`;
        const getTime = (session) => new Date(`${session?.date || race.date}T${session?.time || race.time || "00:00:00Z"}`).getTime();

        const events = [
            { label: "Practice 1:", date: race.FirstPractice, durationMs: 60 * 60 * 1000 },
            { label: race.Sprint ? "Sprint Qualifying:" : "Practice 2:", date: race.SprintQualifying || race.SecondPractice, durationMs: race.Sprint ? 45 * 60 * 1000 : 60 * 60 * 1000 },
            { label: race.Sprint ? "Sprint Race:" : "Practice 3:", date: race.Sprint || race.ThirdPractice, durationMs: race.Sprint ? 40 * 60 * 1000 : 60 * 60 * 1000 },
            { label: "Qualifying:", date: race.Qualifying, durationMs: 60 * 60 * 1000 },
            { label: "Race:", date: { date: race.date, time: race.time }, durationMs: 120 * 60 * 1000 },
        ];

        const mainRaceStart = getTime(events[4].date);
        const mainRaceEnd = mainRaceStart + events[4].durationMs;
        const mainRaceActive = now >= mainRaceStart && now < mainRaceEnd;
        const mainRaceFinished = now >= mainRaceEnd;
        const isPastOrActiveRace = now >= mainRaceStart;

        const scheduleHTML = events.map((e, i) => {
            const dt = formatDate(e.date?.date, e.date?.time, "Not Available", true);
            const dtMobile = formatDate(e.date?.date, e.date?.time, "Not Available", false);
            const startTime = getTime(e.date);
            const endTime = startTime + e.durationMs;
            const isActive = !isNaN(startTime) && now >= startTime && now < endTime;
            const isFinished = !isNaN(endTime) && now >= endTime;

            const relDt = isActive ? "In Session" : formatRelativeDate(e.date?.date, e.date?.time);

            let statusIcon = "";
            if (isFinished && !mainRaceFinished) {
                statusIcon = flagIcon;
            } else if (isActive) {
                statusIcon = stopwatchIcon;
            }

            let wrapperClass = "pb-4";
            if (i === 2) wrapperClass = "pt-5 pb-4";
            if (i === 4) wrapperClass = "pt-5 pb-0";
            if (isActive) wrapperClass += " active-session";
            return `<div class="schedule-row ${wrapperClass}"><div class="schedule-label">${statusIcon}${e.label}</div>   <div class="schedule-date" title="${relDt}"><span class="date-full"><span class="desktop-only">${dt}</span><span class="mobile-only">${dtMobile}</span></span><span class="date-relative">${relDt}</span></div></div>`;
        }).join("");

        copyData = {
            raceName: race.raceName,
            p1: `${events[0].label} ${formatDate(events[0].date?.date, events[0].date?.time)}`,
            p2: `${events[1].label} ${formatDate(events[1].date?.date, events[1].date?.time)}`,
            p3: `${events[2].label} ${formatDate(events[2].date?.date, events[2].date?.time)}`,
            quali: `${events[3].label} ${formatDate(events[3].date?.date, events[3].date?.time)}`,
            race: `${events[4].label} ${formatDate(race.date, race.time)}`,
        };

        defaultDocumentName = `Next Race: ${race.Circuit.Location.country}`;
        if (parseInt(els.yearPicker().value, 10) === currentYear) {
            document.getElementById("document-name").textContent = defaultDocumentName;
        }

        const track = flagData.Data.track.find(t => t.name === race.Circuit.circuitName);
        const flagSpan = track ? ` <span style="margin-left:3px;">${track.flag}</span>` : "";
        const raceRelTime = formatRelativeDate(race.date, race.time);

        let mainRaceIcon = "";
        if (mainRaceFinished) {
            mainRaceIcon = flagIcon;
        } else if (mainRaceActive) {
            mainRaceIcon = stopwatchIcon;
        }

        const statusSpans = `<span class="name-copied"><i class="ti ti-circle-check-filled"></i> Copied</span><span class="name-failed"><i class="ti ti-x"></i> Failed</span>`;

        if (isPastOrActiveRace) {
            els.raceNameBtn().classList.add("past-race");
            const mainRaceRel = mainRaceActive ? "In Session" : raceRelTime;
            els.raceNameBtn().innerHTML = `<span class="name-full">${mainRaceIcon}${race.raceName}${flagSpan}</span><span class="name-relative">${mainRaceIcon}${mainRaceRel}${flagSpan}</span>${statusSpans}`;
        } else {
            els.raceNameBtn().classList.remove("past-race");
            els.raceNameBtn().innerHTML = `<span class="name-full">${mainRaceIcon}${race.raceName}${flagSpan}</span>${statusSpans}`;
        }

        const isSprintWeekend = Boolean(race.Sprint);
        const sprintClass = isSprintWeekend ? " sprint-weekend" : "";
        els.raceDetails().classList.toggle("sprint-weekend", isSprintWeekend);
        document.getElementById("next")?.classList.toggle("sprint-weekend", isSprintWeekend);

        els.raceTrack().textContent = race.Circuit.circuitName;
        els.raceVenue().textContent = `${race.Circuit.Location.locality}, ${race.Circuit.Location.country}`;
        els.raceDetails().innerHTML = `<div class="schedule-container${sprintClass}">${scheduleHTML}</div>`;
        els.raceRound().textContent = `Round ${nextData.MRData.RaceTable.round}`;

        if (track) {
            els.trackLaps().textContent = track.laps;
            els.trackLength().textContent = `${track.length}Km`;
            els.trackDistance().textContent = `${track.distance}Km`;
        } else {
            document.getElementById("trackData").innerHTML = `<p class='errorTxt'>Track data not found.</p>`;
        }
    } catch (err) {
        console.error("Next race load failed:", err);
        els.raceNameBtn().innerHTML = `<p class='errorTxt'>Failed to load race data.</p>`;
    }
}

// === STANDINGS & CALENDAR ===
async function loadStandings(type, year) {
    const isDriver = type === "driver";
    const url = isDriver ? API.drivers(year) : API.constructors(year);
    const tbody = isDriver ? els.driverTbody() : els.constructorTbody();
    const yearEl = isDriver ? els.driverYear() : els.constructorYear();
    const totalEl = isDriver ? els.driverTotal() : els.constructorTotal();
    const errorEl = isDriver ? els.driverError() : els.constructorError();

    const colSpan = isDriver ? 7 : 5;
    showLoading(tbody, colSpan);
    hideError(errorEl);

    try {
        const data = await fetchJSON(url);
        const list = data.MRData.StandingsTable.StandingsLists[0];
        const items = isDriver ? list.DriverStandings : list.ConstructorStandings;

        tbody.innerHTML = "";
        const frag = document.createDocumentFragment();

        const isCurrentSeason = year === currentYear;
        const isPastSeason = year < currentYear;

        items.forEach((item, i) => {
            const row = document.createElement("tr");

            let diff = "";
            if (i > 0) {
                const referencePts = gapMode === 'adjacent' ? parseFloat(items[i - 1].points) : parseFloat(items[0].points);
                const cur = parseFloat(item.points);
                const gap = referencePts - cur;
                diff = Number.isInteger(gap) ? gap : gap.toFixed(1);
                diff = `-${diff}`;
            }

            const pointsCell = `<td>${item.points}<span class="mobile-only">${diff ? ` (${diff})` : ""}</span></td><td class="desktop-only">${diff || "-"}</td>`;

            if (isDriver) {
                const name = `${item.Driver.givenName} ${item.Driver.familyName}`;
                const short = `${item.Driver.givenName[0]}. ${item.Driver.familyName}`;
                row.innerHTML = `
                    <td>${i + 1}</td>
                    <td class="desktop-only">${name}</td>
                    <td class="mobile-only">${short}</td>
                    <td class="desktop-only">${item.Driver.nationality}</td>
                    <td>${item.Constructors.map(c => c.name).join(", ")}</td>
                    ${pointsCell}`;
            } else {
                row.innerHTML = `
                    <td>${i + 1}</td>
                    <td>${item.Constructor.name}</td>
                    <td>${item.Constructor.nationality}</td>
                    ${pointsCell}`;
            }
            frag.appendChild(row);
        });

        tbody.appendChild(frag);
        hideLoading(tbody.closest("table"));

        yearEl.textContent = `${year} ${isDriver ? "Drivers" : "Constructors"} Standings`;
        totalEl.textContent = `${items.length} ${isDriver ? "Drivers" : "Teams"}`;
    } catch (err) {
        if (year > 1950) loadStandings(type, year - 1);
        else { hideLoading(tbody.closest("table")); showError(errorEl, `Failed to load ${year} data.`); }
    }
}

async function loadCalendar(year) {
    const tbody = els.calendarTbody();
    const yearEl = els.calendarYear();
    const totalEl = els.calendarTotal();
    const errorEl = els.calendarError();

    showLoading(tbody, 5);
    hideError(errorEl);

    try {
        const [data, nextData] = await Promise.all([fetchJSON(API.schedule(year)), fetchJSON(API.next)]);
        const races = data.MRData.RaceTable.Races;
        const nextAvailable = syncNextRaceVisibility(nextData);
        const currentRound = nextAvailable ? (nextData.MRData.RaceTable.round ?? nextData.MRData.RaceTable.Races[0]?.round) : null;
        const isCurrentYear = year === currentYear;
        const dateOpts = { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "numeric", hour12: true, year: "numeric" };
        const mobileDateOpts = { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "numeric", hour12: true };

        tbody.innerHTML = "";
        const frag = document.createDocumentFragment();

        races.forEach(race => {
            const row = document.createElement("tr");
            const desktopDate = new Date(`${race.date}T${race.time || "00:00:00"}`).toLocaleString(LOCALE, race.time ? dateOpts : { weekday: "long", day: "numeric", month: "long", year: "numeric" }).replace(/,/g, "");
            const mobileDate = new Date(`${race.date}T${race.time || "00:00:00"}`).toLocaleString(LOCALE, race.time ? mobileDateOpts : { weekday: "short", day: "numeric", month: "short" }).replace(/,/g, "");
            const desktopVenue = `${race.Circuit.Location.locality}, ${race.Circuit.Location.country}`;
            const mobileVenue = race.Circuit.Location.locality || race.Circuit.Location.country;

            row.innerHTML = `<td>${race.round}</td><td>${race.raceName}</td><td class="desktop-only">${race.Circuit.circuitName}</td><td><span class="desktop-only">${desktopVenue}</span><span class="mobile-only">${mobileVenue}</span></td><td><span class="desktop-only">${desktopDate}</span><span class="mobile-only">${mobileDate}</span></td>`;

            if (nextAvailable && isCurrentYear && currentRound && race.round == currentRound) {
                row.classList.add("current-race");
            }
            frag.appendChild(row);
        });

        tbody.appendChild(frag);
        hideLoading(tbody.closest("table"));
        yearEl.textContent = `${year} Race Calendar`;
        totalEl.textContent = `${races.length} Races`;
    } catch (err) {
        hideLoading(tbody.closest("table"));
        showError(errorEl, `Error loading calendar for ${year}.`);
    }
}

// === YEAR PICKER ===
function animateSectionCards() {
    const cards = document.querySelectorAll(".section-card");
    cards.forEach(card => {
        card.classList.remove("animate-fade");
        card.style.animation = "none";
    });
    void document.body.offsetHeight;
    requestAnimationFrame(() => {
        cards.forEach(card => {
            card.style.animation = "";
            card.classList.add("animate-fade");
        });
    });
}

function initYearPicker() {
    const select = els.yearPicker();
    const icon = els.calIcon();

    const frag = document.createDocumentFragment();
    for (let y = 1950; y <= currentYear; y++) {
        const opt = document.createElement('option');
        opt.value = y;
        opt.textContent = y;
        frag.appendChild(opt);
    }
    select.appendChild(frag);
    select.value = currentYear;

    select.addEventListener('change', () => {
        const year = parseInt(select.value, 10);
        window.scrollTo({ top: 0, behavior: "smooth" });
        toggleNextRaceVisibility(year);
        animateSectionCards();
        updateAllTables(year);
        setCalIconVisibility(year !== currentYear);
        document.getElementById("document-name").textContent = year === currentYear ? defaultDocumentName : `${year} Results`;
    });

    icon.style.opacity = '0';
    icon.style.pointerEvents = 'none';
}

function setCalIconVisibility(show) {
    const icon = els.calIcon();
    icon.style.opacity = show ? '1' : '0';
    icon.style.pointerEvents = show ? 'all' : 'none';
    icon.onclick = show ? () => {
        els.yearPicker().value = currentYear;
        window.scrollTo({ top: 0, behavior: "smooth" });
        toggleNextRaceVisibility(currentYear);
        animateSectionCards();
        updateAllTables(currentYear);
        setCalIconVisibility(false);
        document.getElementById("document-name").textContent = defaultDocumentName;
    } : null;
}

function updateAllTables(year) {
    loadStandings("driver", year);
    loadStandings("constructor", year);
    loadCalendar(year);
}

function initScroll() {
    const headerEle = document.getElementById("header");

    const updateHeader = () => {
        if (window.scrollY > 25) {
            headerEle.classList.add("scrolled");
        } else {
            headerEle.classList.remove("scrolled");
        }
        updateActiveNav();
    };

    let ticking = false;
    window.addEventListener("scroll", () => {
        if (!ticking) {
            requestAnimationFrame(() => {
                updateHeader();
                ticking = false;
            });
            ticking = true;
        }
    });

    document.querySelectorAll(".header-nav a").forEach(link => {
        link.addEventListener("click", (e) => {
            const href = link.getAttribute("href");
            if (!href || !href.startsWith("#")) return;
            const targetId = href.substring(1);
            const targetEl = document.getElementById(targetId);
            if (targetEl && targetEl.style.display !== "none") {
                e.preventDefault();
                const headerOffset = 90;
                const elementPosition = targetEl.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
                window.scrollTo({
                    top: offsetPosition,
                    behavior: "smooth"
                });
            }
        });
    });

    updateHeader();
}

function updateActiveNav() {
    const sections = ["next", "driver", "constructor", "calendar"];
    const scrollPosition = window.scrollY + 140;
    const windowHeight = window.innerHeight;
    const bodyHeight = document.body.offsetHeight;
    const nextSec = document.getElementById("next");
    const isNextVisible = nextSec && nextSec.style.display !== "none";

    let currentSection = "";

    if (window.scrollY < 180) {
        currentSection = isNextVisible ? "next" : "driver";
    } else if (bodyHeight > windowHeight + 100 && windowHeight + window.scrollY >= bodyHeight - 60) {
        currentSection = "calendar";
    } else {
        for (const id of sections) {
            const sec = document.getElementById(id);
            if (sec && sec.style.display !== "none") {
                const top = sec.offsetTop;
                const height = sec.offsetHeight;
                if (scrollPosition >= top && scrollPosition < top + height + 40) {
                    currentSection = id;
                }
            }
        }
    }

    if (!currentSection) {
        currentSection = isNextVisible ? "next" : "driver";
    }

    const linkMap = {
        next: { desktop: "raceBtn", mobile: "raceBtnMobile" },
        driver: { desktop: "driverBtn", mobile: "driverBtnMobile" },
        constructor: { desktop: "constructorBtn", mobile: "constructorBtnMobile" },
        calendar: { desktop: "calendarBtn", mobile: "calendarBtnMobile" }
    };

    Object.keys(linkMap).forEach(key => {
        const isCurrent = key === currentSection;
        const dLink = document.getElementById(linkMap[key].desktop);
        const mLink = document.getElementById(linkMap[key].mobile);
        if (dLink) dLink.classList.toggle("active", isCurrent);
        if (mLink) mLink.classList.toggle("active", isCurrent);
    });
}

// === SCROLL RESTORATION TO TOP ===
if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
}
window.scrollTo(0, 0);
if (window.location.hash) {
    history.replaceState(null, "", window.location.pathname + window.location.search);
}

window.addEventListener("load", () => {
    window.scrollTo(0, 0);
    updateActiveNav();
});

// === INIT ===
document.addEventListener("DOMContentLoaded", () => {
    window.scrollTo(0, 0);
    initYearPicker();
    toggleNextRaceVisibility(currentYear);
    loadNextRace();
    updateAllTables(currentYear);
    initScroll();
    animateSectionCards();
    updateActiveNav();

    els.raceDetails()?.addEventListener("click", () => {
        if (window.innerWidth <= 768) {
            els.raceDetails()?.classList.toggle("show-relative");
        }
    });

    document.getElementById("footerBtn").onclick = () => {
        window.open("https://github.com/adm410/Formula-Dashboard", "_blank");
    };
});