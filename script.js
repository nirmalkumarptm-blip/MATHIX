
document.addEventListener("DOMContentLoaded", () => {
    "use strict";

    // ==========================================
    // MATHIX - SMART OFFLINE CALCULATOR
    // ==========================================

    const HISTORY_KEY = "mathix_calculation_history";
    const THEME_KEY = "mathix_theme";
    const SOUND_KEY = "mathix_sound";
    const VIBRATION_KEY = "mathix_vibration";
    const ANGLE_KEY = "mathix_angle_mode";

    const $ = (id) => document.getElementById(id);

    const elements = {
        sidebar: $("sidebar"),
        menuButton: $("menuButton"),
        themeButton: $("themeButton"),
        pageTitle: $("pageTitle"),
        currentDate: $("currentDate"),

        expression: $("expression"),
        result: $("result"),
        calculatorButtons: $("calculatorButtons"),

        scientificExpression: $("scientificExpression"),
        scientificResult: $("scientificResult"),
        scientificButtons: $("scientificButtons"),
        angleButton: $("angleButton"),

        timeOperation: $("timeOperation"),
        addTimeRow: $("addTimeRow"),
        timeRows: $("timeRows"),
        timeResult: $("timeResult"),
        timeResultDetails: $("timeResultDetails"),
        copyTimeResult: $("copyTimeResult"),
        clearTimeCalculator: $("clearTimeCalculator"),
        timeError: $("timeError"),

        dateMode: $("dateMode"),
        dateStart: $("dateStart"),
        dateEnd: $("dateEnd"),
        dateEndGroup: $("dateEndGroup"),
        dateAmountGroup: $("dateAmountGroup"),
        dateDays: $("dateDays"),
        dateMonths: $("dateMonths"),
        dateYears: $("dateYears"),
        dateResult: $("dateResult"),
        dateResultDetails: $("dateResultDetails"),
        copyDateResult: $("copyDateResult"),
        clearDateCalculator: $("clearDateCalculator"),
        dateError: $("dateError"),

        unitCategory: $("unitCategory"),
        unitFrom: $("unitFrom"),
        unitTo: $("unitTo"),
        unitFromValue: $("unitFromValue"),
        unitToValue: $("unitToValue"),
        unitResult: $("unitResult"),
        unitResultDetails: $("unitResultDetails"),
        swapUnits: $("swapUnits"),
        copyUnitResult: $("copyUnitResult"),
        clearUnitConverter: $("clearUnitConverter"),
        unitError: $("unitError"),

        percentageMode: $("percentageMode"),
        percentageValueOne: $("percentageValueOne"),
        percentageValueTwo: $("percentageValueTwo"),
        percentageValueThree: $("percentageValueThree"),
        percentageLabelOne: $("percentageLabelOne"),
        percentageLabelTwo: $("percentageLabelTwo"),
        percentageThirdGroup: $("percentageThirdGroup"),
        percentageResult: $("percentageResult"),
        percentageDetails: $("percentageDetails"),
        percentageError: $("percentageError"),
        copyPercentageResult: $("copyPercentageResult"),
        clearPercentageCalculator: $("clearPercentageCalculator"),

        birthDate: $("birthDate"),
        ageAsOf: $("ageAsOf"),
        ageResult: $("ageResult"),
        ageDetails: $("ageDetails"),
        ageTotalDays: $("ageTotalDays"),
        ageNextBirthday: $("ageNextBirthday"),
        ageError: $("ageError"),
        copyAgeResult: $("copyAgeResult"),
        clearAgeCalculator: $("clearAgeCalculator"),

        historyFilter: $("historyFilter"),
        historyList: $("historyList"),
        historyEmpty: $("historyEmpty"),
        historyCount: $("historyCount"),
        clearHistory: $("clearHistory"),

        soundToggle: $("soundToggle"),
        vibrationToggle: $("vibrationToggle"),
        settingsThemeButton: $("settingsThemeButton"),
        settingsAngleButton: $("settingsAngleButton")
    };

    const pageTitles = {
        home: "Dashboard",
        basic: "Calculator",
        scientific: "Scientific Calculator",
        time: "Time Calculator",
        date: "Date Calculator",
        converter: "Unit Converter",
        percentage: "Percentage Calculator",
        age: "Age Calculator",
        history: "Calculation History",
        settings: "Settings"
    };

    let basicExpression = "";
    let scientificExpression = "";
    let lastTimeResult = "";
    let lastDateResult = "";
    let lastUnitResult = "";
    let lastPercentageResult = "";
    let lastAgeResult = "";

    let history = readStorage(HISTORY_KEY, []);
    if (!Array.isArray(history)) history = [];

    let soundEnabled = readStorage(SOUND_KEY, true);
    let vibrationEnabled = readStorage(VIBRATION_KEY, true);
    let angleMode = readStorage(ANGLE_KEY, "DEG");

    // ==========================================
    // STORAGE
    // ==========================================

    function readStorage(key, fallback) {
        try {
            const value = localStorage.getItem(key);
            return value === null ? fallback : JSON.parse(value);
        } catch {
            return fallback;
        }
    }

    function saveStorage(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {
            console.warn("MATHIX storage error:", error);
        }
    }

    function saveHistory() {
        history = history.slice(0, 500);
        saveStorage(HISTORY_KEY, history);
        renderHistory();
    }

    // ==========================================
    // COMMON HELPERS
    // ==========================================

    function formatNumber(value, maximumFractionDigits = 10) {
        if (!Number.isFinite(value)) return "Error";

        const rounded = Number(value.toFixed(maximumFractionDigits));

        return rounded.toLocaleString("en-IN", {
            maximumFractionDigits,
            useGrouping: true
        });
    }

    function plainNumber(value, maximumFractionDigits = 10) {
        if (!Number.isFinite(value)) return "Error";
        return Number(value.toFixed(maximumFractionDigits)).toString();
    }

    function showError(element, message) {
        if (element) element.textContent = message || "";
    }

    function setText(element, value) {
        if (element) element.textContent = value;
    }

    function addHistory(type, expression, result) {
        history.unshift({
            id: Date.now() + Math.random(),
            type,
            expression: String(expression),
            result: String(result),
            date: new Date().toISOString()
        });

        saveHistory();
    }

    function copyText(value) {
        if (!value) return;

        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(String(value))
                .then(() => notify("Copied"))
                .catch(() => fallbackCopy(value));
        } else {
            fallbackCopy(value);
        }
    }

    function fallbackCopy(value) {
        const textarea = document.createElement("textarea");
        textarea.value = String(value);
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();

        try {
            document.execCommand("copy");
            notify("Copied");
        } catch {
            notify("Copy failed");
        }

        textarea.remove();
    }

    function notify(message) {
        const existing = document.getElementById("mathixToast");

        if (existing) existing.remove();

        const toast = document.createElement("div");
        toast.id = "mathixToast";
        toast.textContent = message;

        Object.assign(toast.style, {
            position: "fixed",
            bottom: "25px",
            left: "50%",
            transform: "translateX(-50%)",
            background: "var(--text-color, #fff)",
            color: "var(--bg-color, #111)",
            padding: "10px 20px",
            borderRadius: "25px",
            zIndex: "99999",
            fontSize: "14px",
            boxShadow: "0 4px 15px rgba(0,0,0,.25)"
        });

        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 1800);
    }

    function feedback() {
        if (soundEnabled) {
            try {
                const AudioContextClass =
                    window.AudioContext || window.webkitAudioContext;

                if (AudioContextClass) {
                    const audio = new AudioContextClass();
                    const oscillator = audio.createOscillator();
                    const gain = audio.createGain();

                    oscillator.connect(gain);
                    gain.connect(audio.destination);

                    oscillator.frequency.value = 520;
                    gain.gain.value = 0.035;

                    oscillator.start();
                    oscillator.stop(audio.currentTime + 0.035);

                    oscillator.onended = () => audio.close();
                }
            } catch {
                // Audio is optional.
            }
        }

        if (vibrationEnabled && navigator.vibrate) {
            navigator.vibrate(12);
        }
    }

    function safeNumber(value) {
        if (value === "" || value === null || value === undefined) {
            return NaN;
        }

        const number = Number(value);
        return Number.isFinite(number) ? number : NaN;
    }

    function dateFromInput(value) {
        if (!value) return null;

        const parts = value.split("-").map(Number);
        if (parts.length !== 3) return null;

        const [year, month, day] = parts;
        const date = new Date(year, month - 1, day);

        if (
            date.getFullYear() !== year ||
            date.getMonth() !== month - 1 ||
            date.getDate() !== day
        ) {
            return null;
        }

        date.setHours(0, 0, 0, 0);
        return date;
    }

    function formatDate(date) {
        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "long",
            year: "numeric"
        });
    }

    function todayInputValue() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const day = String(now.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    // ==========================================
    // NAVIGATION
    // ==========================================

    function showPage(page) {
        document.querySelectorAll("[data-page]").forEach((item) => {
            item.classList.toggle(
                "active",
                item.dataset.page === page
            );
        });

        document.querySelectorAll(".page").forEach((section) => {
            section.classList.toggle(
                "active",
                section.id === `${page}Page`
            );
        });

        setText(elements.pageTitle, pageTitles[page] || "MATHIX");

        if (elements.sidebar) {
            elements.sidebar.classList.remove("open");
        }

        if (elements.menuButton) {
            elements.menuButton.setAttribute("aria-expanded", "false");
        }
    }

    document.querySelectorAll(".nav-item[data-page]").forEach((item) => {
        item.addEventListener("click", () => {
            showPage(item.dataset.page);
        });
    });

    if (elements.menuButton) {
        elements.menuButton.addEventListener("click", () => {
            if (!elements.sidebar) return;

            elements.sidebar.classList.toggle("open");

            elements.menuButton.setAttribute(
                "aria-expanded",
                elements.sidebar.classList.contains("open") ? "true" : "false"
            );
        });
    }

    // ==========================================
    // THEME
    // ==========================================

    function applyTheme(theme) {
        document.documentElement.dataset.theme = theme;
        document.body.classList.toggle("light-theme", theme === "light");

        saveStorage(THEME_KEY, theme);

        const icon = theme === "light" ? "☀" : "☾";

        if (elements.themeButton) {
            elements.themeButton.textContent = icon;
        }

        if (elements.settingsThemeButton) {
            elements.settingsThemeButton.textContent =
                theme === "light" ? "Light Theme" : "Dark Theme";
        }
    }

    function toggleTheme() {
        const current = readStorage(THEME_KEY, "dark");
        applyTheme(current === "dark" ? "light" : "dark");
        feedback();
    }

    if (elements.themeButton) {
        elements.themeButton.addEventListener("click", toggleTheme);
    }

    if (elements.settingsThemeButton) {
        elements.settingsThemeButton.addEventListener("click", toggleTheme);
    }

    applyTheme(readStorage(THEME_KEY, "dark"));

    // ==========================================
    // BASIC CALCULATOR EXPRESSION PARSER
    // ==========================================

    function tokenize(expression) {
        const tokens = [];
        const input = expression.replace(/,/g, "");

        const regex =
            /\s*(?:(\d+(?:\.\d*)?|\.\d+)(?:[eE]([+-]?\d+))?|([+\-*/^()%]))/gy;

        let position = 0;

        while (position < input.length) {
            regex.lastIndex = position;
            const match = regex.exec(input);

            if (!match) {
                throw new Error("Invalid expression");
            }

            position = regex.lastIndex;

            if (match[1] !== undefined) {
                const number = Number(
                    match[1] + (match[2] ? "e" + match[2] : "")
                );

                if (!Number.isFinite(number)) {
                    throw new Error("Invalid number");
                }

                tokens.push({ type: "number", value: number });
            } else {
                tokens.push({ type: "operator", value: match[3] });
            }
        }

        return tokens;
    }

    function evaluateExpression(expression) {
        const tokens = tokenize(expression);
        let index = 0;

        function peek() {
            return tokens[index];
        }

        function consume(value) {
            const token = peek();

            if (!token || token.value !== value) {
                throw new Error("Invalid expression");
            }

            index++;
        }

        function parsePrimary() {
            const token = peek();

            if (!token) throw new Error("Incomplete expression");

            if (token.value === "+") {
                index++;
                return parseUnary();
            }

            if (token.value === "-") {
                index++;
                return -parseUnary();
            }

            if (token.value === "(") {
                index++;
                const value = parseAddition();
                consume(")");
                return value;
            }

            if (token.type === "number") {
                index++;
                return token.value;
            }

            throw new Error("Invalid expression");
        }

        function parsePower() {
            let value = parsePrimary();

            if (peek() && peek().value === "^") {
                index++;
                value = Math.pow(value, parseUnary());
            }

            return value;
        }

        function parseUnary() {
            const token = peek();

            if (token && token.value === "+") {
                index++;
                return parseUnary();
            }

            if (token && token.value === "-") {
                index++;
                return -parseUnary();
            }

            return parsePower();
        }

        function parseMultiplication() {
            let value = parseUnary();

            while (peek() && ["*", "/", "%"].includes(peek().value)) {
                const operator = peek().value;
                index++;

                const right = parseUnary();

                if (operator === "*") value *= right;
                if (operator === "/") {
                    if (right === 0) throw new Error("Cannot divide by zero");
                    value /= right;
                }
                if (operator === "%") {
                    if (right === 0) throw new Error("Cannot divide by zero");
                    value %= right;
                }
            }

            return value;
        }

        function parseAddition() {
            let value = parseMultiplication();

            while (peek() && ["+", "-"].includes(peek().value)) {
                const operator = peek().value;
                index++;

                const right = parseMultiplication();

                value = operator === "+"
                    ? value + right
                    : value - right;
            }

            return value;
        }

        const result = parseAddition();

        if (index !== tokens.length) {
            throw new Error("Invalid expression");
        }

        if (!Number.isFinite(result)) {
            throw new Error("Result is not finite");
        }

        return result;
    }

    function calculateBasic() {
        if (!basicExpression) return;

        try {
            const result = evaluateExpression(basicExpression);
            setText(elements.result, formatNumber(result));
        } catch {
            setText(elements.result, "Error");
        }
    }

    function updateBasicDisplay() {
        setText(elements.expression, basicExpression || "0");
        calculateBasic();
    }

    function basicInput(value) {
        feedback();

        if (value === "AC" || value === "C") {
            basicExpression = "";
            updateBasicDisplay();
            return;
        }

        if (value === "⌫" || value === "DEL" || value === "BACKSPACE") {
            basicExpression = basicExpression.slice(0, -1);
            updateBasicDisplay();
            return;
        }

        if (value === "=" || value === "ENTER") {
            if (!basicExpression) return;

            try {
                const result = evaluateExpression(basicExpression);

                addHistory(
                    "Basic",
                    basicExpression,
                    plainNumber(result)
                );

                basicExpression = plainNumber(result);
                updateBasicDisplay();
            } catch {
                setText(elements.result, "Error");
            }

            return;
        }

        const normalized = {
            "×": "*",
            "÷": "/",
            "−": "-",
            "x": "*"
        }[value] || value;

        if (!/^[0-9.+\-*/^()%]$/.test(normalized)) return;

        if (basicExpression.length >= 100) return;

        basicExpression += normalized;
        updateBasicDisplay();
    }

    function getButtonValue(button) {
        return (
            button.dataset.value ||
            button.dataset.action ||
            button.dataset.number ||
            button.getAttribute("aria-label") ||
            button.textContent.trim()
        );
    }

    if (elements.calculatorButtons) {
        elements.calculatorButtons.addEventListener("click", (event) => {
            const button = event.target.closest("button");
            if (!button) return;

            basicInput(getButtonValue(button));
        });
    }

    // ==========================================
    // SCIENTIFIC CALCULATOR
    // ==========================================

    function scientificTokenize(expression) {
        const normalized = expression
            .replace(/×/g, "*")
            .replace(/÷/g, "/")
            .replace(/−/g, "-")
            .replace(/π/g, "pi")
            .replace(/√/g, "sqrt");

        const regex =
            /\s*(?:(\d+(?:\.\d*)?|\.\d+)(?:[eE]([+-]?\d+))?|([a-zA-Z]+)|([+\-*/^()%!,]))/gy;

        const tokens = [];
        let position = 0;

        while (position < normalized.length) {
            regex.lastIndex = position;
            const match = regex.exec(normalized);

            if (!match) throw new Error("Invalid expression");

            position = regex.lastIndex;

            if (match[1] !== undefined) {
                tokens.push({
                    type: "number",
                    value: Number(
                        match[1] + (match[2] ? "e" + match[2] : "")
                    )
                });
            } else if (match[3]) {
                tokens.push({
                    type: "name",
                    value: match[3].toLowerCase()
                });
            } else {
                tokens.push({
                    type: "operator",
                    value: match[4]
                });
            }
        }

        return tokens;
    }

    function evaluateScientific(expression) {
        const tokens = scientificTokenize(expression);
        let index = 0;

        function peek() {
            return tokens[index];
        }

        function consume(value) {
            if (!peek() || peek().value !== value) {
                throw new Error("Invalid expression");
            }
            index++;
        }

        function factorial(number) {
            if (
                !Number.isInteger(number) ||
                number < 0 ||
                number > 170
            ) {
                throw new Error("Invalid factorial");
            }

            let result = 1;

            for (let i = 2; i <= number; i++) {
                result *= i;
            }

            return result;
        }

        function applyFunction(name, value) {
            const radians = angleMode === "DEG"
                ? value * Math.PI / 180
                : value;

            switch (name) {
                case "sin":
                    return Math.sin(radians);
                case "cos":
                    return Math.cos(radians);
                case "tan":
                    if (Math.abs(Math.cos(radians)) < 1e-12) {
                        throw new Error("Undefined");
                    }
                    return Math.tan(radians);
                case "asin":
                    return angleMode === "DEG"
                        ? Math.asin(value) * 180 / Math.PI
                        : Math.asin(value);
                case "acos":
                    return angleMode === "DEG"
                        ? Math.acos(value) * 180 / Math.PI
                        : Math.acos(value);
                case "atan":
                    return angleMode === "DEG"
                        ? Math.atan(value) * 180 / Math.PI
                        : Math.atan(value);
                case "sqrt":
                    if (value < 0) throw new Error("Invalid square root");
                    return Math.sqrt(value);
                case "log":
                    if (value <= 0) throw new Error("Invalid logarithm");
                    return Math.log10(value);
                case "ln":
                    if (value <= 0) throw new Error("Invalid logarithm");
                    return Math.log(value);
                case "abs":
                    return Math.abs(value);
                case "floor":
                    return Math.floor(value);
                case "ceil":
                    return Math.ceil(value);
                case "round":
                    return Math.round(value);
                default:
                    throw new Error("Unknown function");
            }
        }

        function parsePrimary() {
            const token = peek();

            if (!token) throw new Error("Incomplete expression");

            if (token.value === "+") {
                index++;
                return parseUnary();
            }

            if (token.value === "-") {
                index++;
                return -parseUnary();
            }

            if (token.value === "(") {
                index++;
                const value = parseAddition();
                consume(")");
                return value;
            }

            if (token.type === "number") {
                index++;
                return token.value;
            }

            if (token.type === "name") {
                index++;

                if (token.value === "pi") return Math.PI;
                if (token.value === "e") return Math.E;

                const name = token.value;

                if (peek() && peek().value === "(") {
                    index++;
                    const argument = parseAddition();
                    consume(")");
                    return applyFunction(name, argument);
                }

                throw new Error("Unknown constant");
            }

            throw new Error("Invalid expression");
        }

        function parsePostfix() {
            let value = parsePrimary();

            while (peek() && peek().value === "!") {
                index++;
                value = factorial(value);
            }

            return value;
        }

        function parsePower() {
            let value = parsePostfix();

            if (peek() && peek().value === "^") {
                index++;
                value = Math.pow(value, parseUnary());
            }

            return value;
        }

        function parseUnary() {
            if (peek() && peek().value === "+") {
                index++;
                return parseUnary();
            }

            if (peek() && peek().value === "-") {
                index++;
                return -parseUnary();
            }

            return parsePower();
        }

        function parseMultiplication() {
            let value = parseUnary();

            while (
                peek() &&
                ["*", "/", "%"].includes(peek().value)
            ) {
                const operator = peek().value;
                index++;

                const right = parseUnary();

                if (operator === "*") value *= right;

                if (operator === "/") {
                    if (right === 0) throw new Error("Cannot divide by zero");
                    value /= right;
                }

                if (operator === "%") {
                    if (right === 0) throw new Error("Cannot divide by zero");
                    value %= right;
                }
            }

            return value;
        }

        function parseAddition() {
            let value = parseMultiplication();

            while (
                peek() &&
                ["+", "-"].includes(peek().value)
            ) {
                const operator = peek().value;
                index++;

                const right = parseMultiplication();

                value = operator === "+"
                    ? value + right
                    : value - right;
            }

            return value;
        }

        const result = parseAddition();

        if (index !== tokens.length || !Number.isFinite(result)) {
            throw new Error("Invalid expression");
        }

        return result;
    }

    function updateScientificDisplay() {
        setText(
            elements.scientificExpression,
            scientificExpression || "0"
        );

        if (!scientificExpression) {
            setText(elements.scientificResult, "0");
            return;
        }

        try {
            const result = evaluateScientific(scientificExpression);
            setText(elements.scientificResult, formatNumber(result));
        } catch {
            setText(elements.scientificResult, "—");
        }
    }

    function scientificInput(value) {
        feedback();

        const aliases = {
            "×": "*",
            "÷": "/",
            "−": "-",
            "π": "pi",
            "√": "sqrt",
            "x²": "^2",
            "xʸ": "^",
            "10ˣ": "10^",
            "eˣ": "e^",
            "AC": "AC",
            "DEL": "DEL",
            "⌫": "DEL"
        };

        value = aliases[value] || value;

        if (value === "AC" || value === "C") {
            scientificExpression = "";
            updateScientificDisplay();
            return;
        }

        if (value === "DEL" || value === "BACKSPACE") {
            scientificExpression = scientificExpression.slice(0, -1);
            updateScientificDisplay();
            return;
        }

        if (value === "=" || value === "ENTER") {
            if (!scientificExpression) return;

            try {
                const result = evaluateScientific(scientificExpression);

                addHistory(
                    "Scientific",
                    scientificExpression,
                    plainNumber(result)
                );

                scientificExpression = plainNumber(result);
                updateScientificDisplay();
            } catch {
                setText(elements.scientificResult, "Error");
            }

            return;
        }

        const allowed =
            /^[0-9.+\-*/^()%!,a-zA-Zπ√×÷−²ʸ]$/;

        if (
            !allowed.test(value) &&
            ![
                "sin", "cos", "tan", "asin", "acos", "atan",
                "log", "ln", "sqrt", "abs", "floor", "ceil",
                "round", "pi", "e"
            ].includes(value)
        ) {
            return;
        }

        scientificExpression += value;
        updateScientificDisplay();
    }

    if (elements.scientificButtons) {
        elements.scientificButtons.addEventListener("click", (event) => {
            const button = event.target.closest("button");
            if (!button) return;

            scientificInput(getButtonValue(button));
        });
    }

    function updateAngleMode() {
        setText(elements.angleButton, angleMode);
        setText(elements.settingsAngleButton, angleMode);
        updateScientificDisplay();
    }

    function toggleAngleMode() {
        angleMode = angleMode === "DEG" ? "RAD" : "DEG";
        saveStorage(ANGLE_KEY, angleMode);
        updateAngleMode();
        feedback();
    }

    if (elements.angleButton) {
        elements.angleButton.addEventListener("click", toggleAngleMode);
    }

    if (elements.settingsAngleButton) {
        elements.settingsAngleButton.addEventListener("click", toggleAngleMode);
    }

    // ==========================================
    // TIME CALCULATOR
    // ==========================================

    function createTimeRow() {
        if (!elements.timeRows) return;

        const count = elements.timeRows.querySelectorAll(".time-row").length;

        if (count >= 100) {
            showError(elements.timeError, "Maximum 100 time entries allowed.");
            return;
        }

        const row = document.createElement("div");
        row.className = "time-row";

        row.innerHTML = `
            <span class="time-row-number">${count + 1}</span>
            <input class="time-hours" type="number" min="0" max="999999" placeholder="Hours" inputmode="numeric">
            <span>:</span>
            <input class="time-minutes" type="number" min="0" max="59" placeholder="Minutes" inputmode="numeric">
            <button type="button" class="remove-time-row" aria-label="Remove time">×</button>
        `;

        elements.timeRows.appendChild(row);

        row.querySelectorAll("input").forEach((input) => {
            input.addEventListener("input", calculateTime);
        });

        row.querySelector(".remove-time-row").addEventListener("click", () => {
            const rows = elements.timeRows.querySelectorAll(".time-row");

            if (rows.length <= 1) {
                row.querySelectorAll("input").forEach((input) => {
                    input.value = "";
                });
            } else {
                row.remove();
            }

            renumberTimeRows();
            calculateTime();
        });

        calculateTime();
    }

    function renumberTimeRows() {
        if (!elements.timeRows) return;

        elements.timeRows
            .querySelectorAll(".time-row-number")
            .forEach((number, index) => {
                number.textContent = index + 1;
            });
    }

    function calculateTime() {
        if (!elements.timeRows) return;

        showError(elements.timeError, "");

        const rows = [
            ...elements.timeRows.querySelectorAll(".time-row")
        ];

        if (!rows.length) {
            setText(elements.timeResult, "00:00");
            return;
        }

        let totalMinutes = 0;
        let validRows = 0;

        for (const row of rows) {
            const hoursInput = row.querySelector(".time-hours");
            const minutesInput = row.querySelector(".time-minutes");

            const hoursValue = hoursInput ? hoursInput.value.trim() : "";
            const minutesValue = minutesInput ? minutesInput.value.trim() : "";

            if (hoursValue === "" && minutesValue === "") continue;

            const hours = hoursValue === "" ? 0 : Number(hoursValue);
            const minutes = minutesValue === "" ? 0 : Number(minutesValue);

            if (
                !Number.isSafeInteger(hours) ||
                !Number.isInteger(minutes) ||
                hours < 0 ||
                minutes < 0 ||
                minutes > 59
            ) {
                showError(
                    elements.timeError,
                    "Enter valid hours and minutes (0–59 minutes)."
                );
                setText(elements.timeResult, "—");
                lastTimeResult = "";
                return;
            }

            totalMinutes += hours * 60 + minutes;
            validRows++;
        }

        if (!validRows) {
            setText(elements.timeResult, "00:00");
            setText(elements.timeResultDetails, "Enter your time values.");
            lastTimeResult = "";
            return;
        }

        const operation = elements.timeOperation
            ? elements.timeOperation.value
            : "add";

        if (operation === "subtract") {
            const values = rows
                .map((row) => {
                    const h = Number(row.querySelector(".time-hours")?.value || 0);
                    const m = Number(row.querySelector(".time-minutes")?.value || 0);
                    return h * 60 + m;
                })
                .filter((value, index) => {
                    const row = rows[index];
                    return (
                        row.querySelector(".time-hours")?.value ||
                        row.querySelector(".time-minutes")?.value
                    );
                });

            if (!values.length) return;

            totalMinutes = values[0];

            for (let i = 1; i < values.length; i++) {
                totalMinutes -= values[i];
            }
        }

        const sign = totalMinutes < 0 ? "-" : "";
        const absolute = Math.abs(totalMinutes);

        const hours = Math.floor(absolute / 60);
        const minutes = absolute % 60;

        const result = `${sign}${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;

        setText(elements.timeResult, result);
        setText(
            elements.timeResultDetails,
            `${sign}${formatNumber(absolute / 60, 4)} total hours • ${sign}${formatNumber(absolute, 0)} total minutes`
        );

        lastTimeResult = result;
    }

    if (elements.addTimeRow) {
        elements.addTimeRow.addEventListener("click", createTimeRow);
    }

    if (elements.timeOperation) {
        elements.timeOperation.addEventListener("change", calculateTime);
    }

    if (elements.clearTimeCalculator) {
        elements.clearTimeCalculator.addEventListener("click", () => {
            if (!elements.timeRows) return;

            elements.timeRows.innerHTML = "";
            showError(elements.timeError, "");
            lastTimeResult = "";
            createTimeRow();
            createTimeRow();
            setText(elements.timeResult, "00:00");
            setText(elements.timeResultDetails, "");
        });
    }

    if (elements.copyTimeResult) {
        elements.copyTimeResult.addEventListener("click", () => {
            if (!lastTimeResult) return;

            copyText(lastTimeResult);

            addHistory(
                "Time",
                "Time calculation",
                lastTimeResult
            );
        });
    }

    // ==========================================
    // DATE CALCULATOR
    // ==========================================

    function clampDateMonth(date, monthsToAdd) {
        const originalDay = date.getDate();
        const target = new Date(
            date.getFullYear(),
            date.getMonth() + monthsToAdd,
            1
        );

        const lastDay = new Date(
            target.getFullYear(),
            target.getMonth() + 1,
            0
        ).getDate();

        target.setDate(Math.min(originalDay, lastDay));
        return target;
    }

    function updateDateMode() {
        const mode = elements.dateMode ? elements.dateMode.value : "difference";

        if (elements.dateEndGroup) {
            elements.dateEndGroup.style.display =
                mode === "difference" ? "" : "none";
        }

        if (elements.dateAmountGroup) {
            elements.dateAmountGroup.style.display =
                mode === "difference" ? "none" : "";
        }

        calculateDate();
    }

    function calculateDate() {
        if (!elements.dateStart) return;

        showError(elements.dateError, "");

        const start = dateFromInput(elements.dateStart.value);

        if (!start) {
            setText(elements.dateResult, "—");
            setText(elements.dateResultDetails, "");
            lastDateResult = "";
            return;
        }

        const mode = elements.dateMode ? elements.dateMode.value : "difference";

        if (mode === "difference") {
            const end = dateFromInput(elements.dateEnd?.value);

            if (!end) {
                setText(elements.dateResult, "—");
                setText(elements.dateResultDetails, "Select an end date.");
                lastDateResult = "";
                return;
            }

            const difference = Math.abs(end - start);
            const totalDays = Math.round(difference / 86400000);

            let years = end.getFullYear() - start.getFullYear();
            let months = end.getMonth() - start.getMonth();
            let days = end.getDate() - start.getDate();

            if (days < 0) {
                months--;
                const previousMonthDays = new Date(
                    end.getFullYear(),
                    end.getMonth(),
                    0
                ).getDate();

                days += previousMonthDays;
            }

            if (months < 0) {
                years--;
                months += 12;
            }

            if (end < start) {
                years = start.getFullYear() - end.getFullYear();
                months = start.getMonth() - end.getMonth();
                days = start.getDate() - end.getDate();

                if (days < 0) {
                    months--;
                    days += new Date(
                        start.getFullYear(),
                        start.getMonth(),
                        0
                    ).getDate();
                }

                if (months < 0) {
                    years--;
                    months += 12;
                }
            }

            const result = `${years} years, ${months} months, ${days} days`;

            setText(elements.dateResult, `${totalDays.toLocaleString("en-IN")} days`);
            setText(elements.dateResultDetails, result);

            lastDateResult =
                `${formatDate(start)} to ${formatDate(end)}: ${totalDays} days (${result})`;
        } else {
            const days = Number(elements.dateDays?.value || 0);
            const months = Number(elements.dateMonths?.value || 0);
            const years = Number(elements.dateYears?.value || 0);

            if (
                !Number.isSafeInteger(days) ||
                !Number.isSafeInteger(months) ||
                !Number.isSafeInteger(years) ||
                Math.abs(days) > 1000000 ||
                Math.abs(months) > 120000 ||
                Math.abs(years) > 10000
            ) {
                showError(elements.dateError, "Enter a valid date amount.");
                setText(elements.dateResult, "—");
                lastDateResult = "";
                return;
            }

            const direction = mode === "subtract" ? -1 : 1;

            let resultDate = new Date(start);
            resultDate = clampDateMonth(resultDate, direction * (months + years * 12));
            resultDate.setDate(resultDate.getDate() + direction * days);

            if (!Number.isFinite(resultDate.getTime())) {
                showError(elements.dateError, "Date is outside the supported range.");
                setText(elements.dateResult, "—");
                lastDateResult = "";
                return;
            }

            setText(elements.dateResult, formatDate(resultDate));
            setText(
                elements.dateResultDetails,
                `${mode === "subtract" ? "Subtracted" : "Added"} from ${formatDate(start)}`
            );

            lastDateResult = formatDate(resultDate);
        }
    }

    if (elements.dateMode) {
        elements.dateMode.addEventListener("change", updateDateMode);
    }

    [
        elements.dateStart,
        elements.dateEnd,
        elements.dateDays,
        elements.dateMonths,
        elements.dateYears
    ].forEach((input) => {
        if (input) {
            input.addEventListener("input", calculateDate);
            input.addEventListener("change", calculateDate);
        }
    });

    if (elements.clearDateCalculator) {
        elements.clearDateCalculator.addEventListener("click", () => {
            if (elements.dateStart) elements.dateStart.value = todayInputValue();
            if (elements.dateEnd) elements.dateEnd.value = todayInputValue();
            if (elements.dateDays) elements.dateDays.value = "0";
            if (elements.dateMonths) elements.dateMonths.value = "0";
            if (elements.dateYears) elements.dateYears.value = "0";

            showError(elements.dateError, "");
            lastDateResult = "";
            calculateDate();
        });
    }

    if (elements.copyDateResult) {
        elements.copyDateResult.addEventListener("click", () => {
            if (!lastDateResult) return;

            copyText(lastDateResult);
            addHistory("Date", "Date calculation", lastDateResult);
        });
    }

    // ==========================================
    // UNIT CONVERTER
    // ==========================================

    const unitDefinitions = {
        length: {
            meter: 1,
            kilometer: 1000,
            centimeter: 0.01,
            millimeter: 0.001,
            mile: 1609.344,
            yard: 0.9144,
            foot: 0.3048,
            inch: 0.0254
        },

        weight: {
            kilogram: 1,
            gram: 0.001,
            milligram: 0.000001,
            metric_ton: 1000,
            pound: 0.45359237,
            ounce: 0.028349523125
        },

        area: {
            square_meter: 1,
            square_kilometer: 1000000,
            square_centimeter: 0.0001,
            hectare: 10000,
            acre: 4046.8564224,
            square_foot: 0.09290304,
            square_yard: 0.83612736
        },

        volume: {
            liter: 1,
            milliliter: 0.001,
            cubic_meter: 1000,
            gallon_us: 3.785411784,
            quart_us: 0.946352946,
            pint_us: 0.473176473,
            cup_us: 0.2365882365
        },

        speed: {
            meter_per_second: 1,
            kilometer_per_hour: 0.2777777778,
            mile_per_hour: 0.44704,
            knot: 0.5144444444
        },

        time: {
            second: 1,
            millisecond: 0.001,
            minute: 60,
            hour: 3600,
            day: 86400,
            week: 604800
        },

        data: {
            byte: 1,
            kilobyte: 1024,
            megabyte: 1048576,
            gigabyte: 1073741824,
            terabyte: 1099511627776,
            bit: 0.125
        }
    };

    const unitLabels = {
        meter: "Meter",
        kilometer: "Kilometer",
        centimeter: "Centimeter",
        millimeter: "Millimeter",
        mile: "Mile",
        yard: "Yard",
        foot: "Foot",
        inch: "Inch",
        kilogram: "Kilogram",
        gram: "Gram",
        milligram: "Milligram",
        metric_ton: "Metric Ton",
        pound: "Pound",
        ounce: "Ounce",
        square_meter: "Square Meter",
        square_kilometer: "Square Kilometer",
        square_centimeter: "Square Centimeter",
        hectare: "Hectare",
        acre: "Acre",
        square_foot: "Square Foot",
        square_yard: "Square Yard",
        liter: "Liter",
        milliliter: "Milliliter",
        cubic_meter: "Cubic Meter",
        gallon_us: "US Gallon",
        quart_us: "US Quart",
        pint_us: "US Pint",
        cup_us: "US Cup",
        meter_per_second: "Meter/Second",
        kilometer_per_hour: "Kilometer/Hour",
        mile_per_hour: "Mile/Hour",
        knot: "Knot",
        second: "Second",
        millisecond: "Millisecond",
        minute: "Minute",
        hour: "Hour",
        day: "Day",
        week: "Week",
        byte: "Byte",
        kilobyte: "Kilobyte",
        megabyte: "Megabyte",
        gigabyte: "Gigabyte",
        terabyte: "Terabyte",
        bit: "Bit",
        celsius: "Celsius",
        fahrenheit: "Fahrenheit",
        kelvin: "Kelvin"
    };

    function populateUnitOptions() {
        if (!elements.unitCategory) return;

        const category = elements.unitCategory.value;
        const units = category === "temperature"
            ? ["celsius", "fahrenheit", "kelvin"]
            : Object.keys(unitDefinitions[category] || {});

        [elements.unitFrom, elements.unitTo].forEach((select) => {
            if (!select) return;

            const previous = select.value;
            select.innerHTML = "";

            units.forEach((unit) => {
                const option = document.createElement("option");
                option.value = unit;
                option.textContent = unitLabels[unit] || unit;
                select.appendChild(option);
            });

            if (units.includes(previous)) {
                select.value = previous;
            }
        });

        if (elements.unitFrom && elements.unitTo) {
            if (elements.unitFrom.value === elements.unitTo.value && units.length > 1) {
                elements.unitTo.selectedIndex = 1;
            }
        }

        calculateUnit();
    }

    function convertTemperature(value, from, to) {
        let celsius;

        if (from === "celsius") celsius = value;
        if (from === "fahrenheit") celsius = (value - 32) * 5 / 9;
        if (from === "kelvin") celsius = value - 273.15;

        if (to === "celsius") return celsius;
        if (to === "fahrenheit") return celsius * 9 / 5 + 32;
        if (to === "kelvin") return celsius + 273.15;

        throw new Error("Invalid temperature unit");
    }

    function calculateUnit() {
        if (!elements.unitFromValue) return;

        showError(elements.unitError, "");

        const value = safeNumber(elements.unitFromValue.value);

        if (!Number.isFinite(value)) {
            setText(elements.unitResult, "—");
            setText(elements.unitResultDetails, "");
            if (elements.unitToValue) elements.unitToValue.value = "";
            lastUnitResult = "";
            return;
        }

        const category = elements.unitCategory?.value || "length";
        const from = elements.unitFrom?.value;
        const to = elements.unitTo?.value;

        try {
            let result;

            if (category === "temperature") {
                result = convertTemperature(value, from, to);
            } else {
                const units = unitDefinitions[category];

                if (!units || !units[from] || !units[to]) {
                    throw new Error("Select valid units");
                }

                result = value * units[from] / units[to];
            }

            if (!Number.isFinite(result)) {
                throw new Error("Invalid conversion");
            }

            const formatted = plainNumber(result, 10);

            if (elements.unitToValue) {
                elements.unitToValue.value = formatted;
            }

            setText(elements.unitResult, formatNumber(result));
            setText(
                elements.unitResultDetails,
                `${formatNumber(value)} ${unitLabels[from]} = ${formatNumber(result)} ${unitLabels[to]}`
            );

            lastUnitResult =
                `${value} ${unitLabels[from]} = ${formatted} ${unitLabels[to]}`;
        } catch (error) {
            showError(elements.unitError, error.message);
            setText(elements.unitResult, "—");
            setText(elements.unitResultDetails, "");
            if (elements.unitToValue) elements.unitToValue.value = "";
            lastUnitResult = "";
        }
    }

    if (elements.unitCategory) {
        elements.unitCategory.addEventListener("change", populateUnitOptions);
    }

    [
        elements.unitFrom,
        elements.unitTo,
        elements.unitFromValue
    ].forEach((input) => {
        if (!input) return;

        input.addEventListener("input", calculateUnit);
        input.addEventListener("change", calculateUnit);
    });

    if (elements.swapUnits) {
        elements.swapUnits.addEventListener("click", () => {
            if (!elements.unitFrom || !elements.unitTo) return;

            const from = elements.unitFrom.value;
            elements.unitFrom.value = elements.unitTo.value;
            elements.unitTo.value = from;

            calculateUnit();
            feedback();
        });
    }

    if (elements.copyUnitResult) {
        elements.copyUnitResult.addEventListener("click", () => {
            if (!lastUnitResult) return;

            copyText(lastUnitResult);
            addHistory("Converter", "Unit conversion", lastUnitResult);
        });
    }

    if (elements.clearUnitConverter) {
        elements.clearUnitConverter.addEventListener("click", () => {
            if (elements.unitFromValue) elements.unitFromValue.value = "";
            if (elements.unitToValue) elements.unitToValue.value = "";

            showError(elements.unitError, "");
            setText(elements.unitResult, "—");
            setText(elements.unitResultDetails, "");
            lastUnitResult = "";
        });
    }

    // ==========================================
    // PERCENTAGE CALCULATOR
    // ==========================================

    function updatePercentageLabels() {
        if (!elements.percentageMode) return;

        const mode = elements.percentageMode.value;

        const labels = {
            of: ["Percentage (%)", "Total Value"],
            is: ["Part Value", "Total Value"],
            change: ["Original Value", "New Value"],
            difference: ["First Value", "Second Value"]
        };

        const selected = labels[mode] || labels.of;

        setText(elements.percentageLabelOne, selected[0]);
        setText(elements.percentageLabelTwo, selected[1]);

        if (elements.percentageThirdGroup) {
            elements.percentageThirdGroup.style.display = "none";
        }

        if (elements.percentageValueThree) {
            elements.percentageValueThree.value = "";
        }

        calculatePercentage();
    }

    function calculatePercentage() {
        if (!elements.percentageValueOne || !elements.percentageValueTwo) {
            return;
        }

        showError(elements.percentageError, "");

        const first = safeNumber(elements.percentageValueOne.value);
        const second = safeNumber(elements.percentageValueTwo.value);
        const mode = elements.percentageMode?.value || "of";

        if (!Number.isFinite(first) || !Number.isFinite(second)) {
            setText(elements.percentageResult, "—");
            setText(elements.percentageDetails, "");
            lastPercentageResult = "";
            return;
        }

        let result;
        let details;

        switch (mode) {
            case "of":
                result = first / 100 * second;
                details = `${formatNumber(first)}% of ${formatNumber(second)}`;
                break;

            case "is":
                if (second === 0) {
                    showError(elements.percentageError, "Total value cannot be zero.");
                    return;
                }

                result = first / second * 100;
                details = `${formatNumber(first)} is ${formatNumber(result)}% of ${formatNumber(second)}`;
                break;

            case "change":
                if (first === 0) {
                    showError(elements.percentageError, "Original value cannot be zero.");
                    return;
                }

                result = (second - first) / Math.abs(first) * 100;

                details = result >= 0
                    ? `${formatNumber(result)}% increase`
                    : `${formatNumber(Math.abs(result))}% decrease`;

                break;

            case "difference":
                const average = (Math.abs(first) + Math.abs(second)) / 2;

                if (average === 0) {
                    result = 0;
                } else {
                    result = Math.abs(first - second) / average * 100;
                }

                details = `Percentage difference between ${formatNumber(first)} and ${formatNumber(second)}`;
                break;

            default:
                return;
        }

        if (!Number.isFinite(result)) {
            showError(elements.percentageError, "Unable to calculate this result.");
            return;
        }

        setText(elements.percentageResult, `${formatNumber(result)}%`);
        setText(elements.percentageDetails, details);

        lastPercentageResult =
            `${details}: ${plainNumber(result)}%`;
    }

    if (elements.percentageMode) {
        elements.percentageMode.addEventListener("change", updatePercentageLabels);
    }

    [
        elements.percentageValueOne,
        elements.percentageValueTwo
    ].forEach((input) => {
        if (input) input.addEventListener("input", calculatePercentage);
    });

    if (elements.clearPercentageCalculator) {
        elements.clearPercentageCalculator.addEventListener("click", () => {
            if (elements.percentageValueOne) elements.percentageValueOne.value = "";
            if (elements.percentageValueTwo) elements.percentageValueTwo.value = "";
            if (elements.percentageValueThree) elements.percentageValueThree.value = "";

            showError(elements.percentageError, "");
            setText(elements.percentageResult, "—");
            setText(elements.percentageDetails, "");
            lastPercentageResult = "";
        });
    }

    if (elements.copyPercentageResult) {
        elements.copyPercentageResult.addEventListener("click", () => {
            if (!lastPercentageResult) return;

            copyText(lastPercentageResult);
            addHistory(
                "Percentage",
                "Percentage calculation",
                lastPercentageResult
            );
        });
    }

    // ==========================================
    // AGE CALCULATOR
    // ==========================================

    function nextBirthdayFor(birth, reference) {
        let year = reference.getFullYear();

        function birthdayIn(targetYear) {
            const month = birth.getMonth();
            const day = birth.getDate();

            // February 29 birthdays use February 28 in non-leap years.
            if (
                month === 1 &&
                day === 29 &&
                new Date(targetYear, 1, 29).getMonth() !== 1
            ) {
                return new Date(targetYear, 1, 28);
            }

            return new Date(targetYear, month, day);
        }

        let next = birthdayIn(year);

        if (next < reference) {
            year++;
            next = birthdayIn(year);
        }

        next.setHours(0, 0, 0, 0);
        return next;
    }

    function calculateAge() {
        if (!elements.birthDate || !elements.ageAsOf) return;

        showError(elements.ageError, "");

        const birth = dateFromInput(elements.birthDate.value);
        const reference = dateFromInput(elements.ageAsOf.value);

        if (!birth || !reference) {
            setText(elements.ageResult, "—");
            setText(elements.ageDetails, "");
            setText(elements.ageTotalDays, "");
            setText(elements.ageNextBirthday, "");
            lastAgeResult = "";
            return;
        }

        if (birth > reference) {
            showError(elements.ageError, "Birth date cannot be after the selected date.");
            setText(elements.ageResult, "—");
            lastAgeResult = "";
            return;
        }

        let years = reference.getFullYear() - birth.getFullYear();
        let months = reference.getMonth() - birth.getMonth();
        let days = reference.getDate() - birth.getDate();

        if (days < 0) {
            months--;

            const previousMonthDays = new Date(
                reference.getFullYear(),
                reference.getMonth(),
                0
            ).getDate();

            days += previousMonthDays;
        }

        if (months < 0) {
            years--;
            months += 12;
        }

        const totalDays = Math.round(
            (reference - birth) / 86400000
        );

        const nextBirthday = nextBirthdayFor(birth, reference);
        const daysUntilBirthday = Math.round(
            (nextBirthday - reference) / 86400000
        );

        const result = `${years} Years, ${months} Months, ${days} Days`;

        setText(elements.ageResult, `${years} Years`);
        setText(elements.ageDetails, result);
        setText(
            elements.ageTotalDays,
            `${totalDays.toLocaleString("en-IN")} days lived`
        );
        setText(
            elements.ageNextBirthday,
            daysUntilBirthday === 0
                ? "Today is your birthday!"
                : `${daysUntilBirthday} days until next birthday`
        );

        lastAgeResult =
            `Age: ${result}. Total days: ${totalDays}. Next birthday: ${formatDate(nextBirthday)}.`;
    }

    if (elements.birthDate) {
        elements.birthDate.addEventListener("change", calculateAge);
    }

    if (elements.ageAsOf) {
        elements.ageAsOf.addEventListener("change", calculateAge);
    }

    if (elements.clearAgeCalculator) {
        elements.clearAgeCalculator.addEventListener("click", () => {
            if (elements.birthDate) elements.birthDate.value = "";
            if (elements.ageAsOf) elements.ageAsOf.value = todayInputValue();

            showError(elements.ageError, "");
            setText(elements.ageResult, "—");
            setText(elements.ageDetails, "");
            setText(elements.ageTotalDays, "");
            setText(elements.ageNextBirthday, "");
            lastAgeResult = "";
        });
    }

    if (elements.copyAgeResult) {
        elements.copyAgeResult.addEventListener("click", () => {
            if (!lastAgeResult) return;

            copyText(lastAgeResult);
            addHistory("Age", "Age calculation", lastAgeResult);
        });
    }

    // ==========================================
    // HISTORY
    // ==========================================

    function renderHistory() {
        if (!elements.historyList) return;

        const filter = elements.historyFilter
            ? elements.historyFilter.value
            : "all";

        const filtered = history.filter((item) => {
            return filter === "all" || item.type === filter;
        });

        elements.historyList.innerHTML = "";

        if (elements.historyCount) {
            elements.historyCount.textContent = history.length;
        }

        if (elements.historyEmpty) {
            elements.historyEmpty.style.display =
                filtered.length ? "none" : "";
        }

        filtered.forEach((item) => {
            const card = document.createElement("div");
            card.className = "history-item";

            const content = document.createElement("div");
            content.className = "history-content";

            const type = document.createElement("div");
            type.className = "history-type";
            type.textContent = item.type || "Calculation";

            const expression = document.createElement("div");
            expression.className = "history-expression";
            expression.textContent = item.expression || "";

            const result = document.createElement("div");
            result.className = "history-result";
            result.textContent = item.result || "";

            const date = document.createElement("div");
            date.className = "history-date";

            const parsedDate = new Date(item.date);
            date.textContent = Number.isNaN(parsedDate.getTime())
                ? ""
                : parsedDate.toLocaleString("en-IN");

            content.append(type, expression, result, date);

            const actions = document.createElement("div");
            actions.className = "history-actions";

            const copyButton = document.createElement("button");
            copyButton.type = "button";
            copyButton.textContent = "Copy";
            copyButton.addEventListener("click", () => {
                copyText(item.result);
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "Delete";
            deleteButton.addEventListener("click", () => {
                history = history.filter((entry) => entry.id !== item.id);
                saveHistory();
            });

            actions.append(copyButton, deleteButton);
            card.append(content, actions);
            elements.historyList.appendChild(card);
        });
    }

    if (elements.historyFilter) {
        elements.historyFilter.addEventListener("change", renderHistory);
    }

    if (elements.clearHistory) {
        elements.clearHistory.addEventListener("click", () => {
            if (!history.length) return;

            if (confirm("Clear all calculation history?")) {
                history = [];
                saveHistory();
            }
        });
    }

    // ==========================================
    // SETTINGS
    // ==========================================

    function updateSettingsUI() {
        if (elements.soundToggle) {
            elements.soundToggle.checked = soundEnabled;
        }

        if (elements.vibrationToggle) {
            elements.vibrationToggle.checked = vibrationEnabled;
        }
    }

    if (elements.soundToggle) {
        elements.soundToggle.addEventListener("change", () => {
            soundEnabled = elements.soundToggle.checked;
            saveStorage(SOUND_KEY, soundEnabled);
        });
    }

    if (elements.vibrationToggle) {
        elements.vibrationToggle.addEventListener("change", () => {
            vibrationEnabled = elements.vibrationToggle.checked;
            saveStorage(VIBRATION_KEY, vibrationEnabled);
        });
    }

    // ==========================================
    // KEYBOARD SUPPORT
    // ==========================================

    document.addEventListener("keydown", (event) => {
        const active = document.activeElement;

        const isTyping =
            active &&
            (
                active.tagName === "INPUT" ||
                active.tagName === "TEXTAREA" ||
                active.tagName === "SELECT" ||
                active.isContentEditable
            );

        if (isTyping) return;

        const basicPage = $("basicPage");
        const scientificPage = $("scientificPage");

        const basicActive = basicPage?.classList.contains("active");
        const scientificActive = scientificPage?.classList.contains("active");

        if (!basicActive && !scientificActive) return;

        if (event.key === "Escape") {
            if (basicActive) basicInput("AC");
            if (scientificActive) scientificInput("AC");
            return;
        }

        if (event.key === "Backspace") {
            event.preventDefault();

            if (basicActive) basicInput("DEL");
            if (scientificActive) scientificInput("DEL");

            return;
        }

        if (event.key === "Enter" || event.key === "=") {
            event.preventDefault();

            if (basicActive) basicInput("=");
            if (scientificActive) scientificInput("=");

            return;
        }

        if (/^[0-9.+\-*/()%]$/.test(event.key)) {
            if (basicActive) basicInput(event.key);
            if (scientificActive) scientificInput(event.key);
        }
    });

    // ==========================================
    // DATE DISPLAY
    // ==========================================

    if (elements.currentDate) {
        elements.currentDate.textContent =
            new Date().toLocaleDateString("en-IN", {
                weekday: "long",
                day: "2-digit",
                month: "long",
                year: "numeric"
            });
    }

    // ==========================================
    // INITIALIZE
    // ==========================================

    updateBasicDisplay();
    updateScientificDisplay();
    updateAngleMode();
    updateSettingsUI();
    renderHistory();

    if (elements.timeRows && !elements.timeRows.querySelector(".time-row")) {
        createTimeRow();
        createTimeRow();
    } else {
        calculateTime();
    }

    if (elements.dateStart && !elements.dateStart.value) {
        elements.dateStart.value = todayInputValue();
    }

    if (elements.dateEnd && !elements.dateEnd.value) {
        elements.dateEnd.value = todayInputValue();
    }

    if (elements.ageAsOf && !elements.ageAsOf.value) {
        elements.ageAsOf.value = todayInputValue();
    }

    updateDateMode();
    populateUnitOptions();
    updatePercentageLabels();

    // External settings access
    window.MATHIX_SETTINGS = {
        getHistory: () => [...history],
        clearHistory: () => {
            history = [];
            saveHistory();
        },
        getTheme: () => readStorage(THEME_KEY, "dark"),
        setTheme: applyTheme,
        getAngleMode: () => angleMode,
        setAngleMode: (mode) => {
            if (mode === "DEG" || mode === "RAD") {
                angleMode = mode;
                saveStorage(ANGLE_KEY, mode);
                updateAngleMode();
            }
        }
    };

    console.log("MATHIX Calculator Initialized Successfully");
});
