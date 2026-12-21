
document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // STORAGE AND COMMON HELPERS
    // ==========================================

    const HISTORY_KEY = "mathix_calculation_history";
    const THEME_KEY = "mathix_theme";
    const SOUND_KEY = "mathix_sound";
    const VIBRATION_KEY = "mathix_vibration";
    const ANGLE_KEY = "mathix_angle_mode";

    function readStorage(key, fallback) {
        try {
            const value = localStorage.getItem(key);
            return value === null ? fallback : value;
        } catch (error) {
            return fallback;
        }
    }

    function writeStorage(key, value) {
        try {
            localStorage.setItem(key, value);
        } catch (error) {
            console.error("Storage error:", error);
        }
    }

    function formatNumber(number) {
        if (!Number.isFinite(Number(number))) return "Error";

        return Number(number).toLocaleString("en-IN", {
            maximumFractionDigits: 10
        });
    }

    function cleanNumber(number) {
        return Number(Number(number).toPrecision(12));
    }

    function getTodayISO() {
        const date = new Date();
        const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
        return local.toISOString().slice(0, 10);
    }

    function parseISODate(value) {
        if (!value) return null;

        const parts = value.split("-").map(Number);
        if (parts.length !== 3 || parts.some(Number.isNaN)) return null;

        const date = new Date(parts[0], parts[1] - 1, parts[2]);
        if (
            date.getFullYear() !== parts[0] ||
            date.getMonth() !== parts[1] - 1 ||
            date.getDate() !== parts[2]
        ) return null;

        date.setHours(0, 0, 0, 0);
        return date;
    }

    function formatDate(date) {
        return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    function daysBetween(first, second) {
        const a = Date.UTC(first.getFullYear(), first.getMonth(), first.getDate());
        const b = Date.UTC(second.getFullYear(), second.getMonth(), second.getDate());
        return Math.round((b - a) / 86400000);
    }

    async function copyText(text) {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(String(text));
            return true;
        }

        const textarea = document.createElement("textarea");
        textarea.value = String(text);
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();

        const copied = document.execCommand("copy");
        textarea.remove();

        if (!copied) throw new Error("Copy failed");
        return true;
    }

    function showCopyFeedback(button, originalText = "Copy Result") {
        button.textContent = "Copied!";
        setTimeout(() => {
            button.textContent = originalText;
        }, 1400);
    }

    // ==========================================
    // ELEMENTS
    // ==========================================

    const sidebar = document.getElementById("sidebar");
    const menuButton = document.getElementById("menuButton");
    const themeButton = document.getElementById("themeButton");
    const pageTitle = document.getElementById("pageTitle");
    const currentDate = document.getElementById("currentDate");

    const expressionDisplay = document.getElementById("expression");
    const resultDisplay = document.getElementById("result");
    const scientificExpression = document.getElementById("scientificExpression");
    const scientificResult = document.getElementById("scientificResult");

    const buttons = document.getElementById("calculatorButtons");
    const scientificButtons = document.getElementById("scientificButtons");
    const angleButton = document.getElementById("angleButton");

    const calculatorPage = document.getElementById("calculatorPage");
    const scientificPage = document.getElementById("scientificPage");
    const timePage = document.getElementById("timePage");
    const datePage = document.getElementById("datePage");
    const converterPage = document.getElementById("converterPage");
    const percentagePage = document.getElementById("percentagePage");
    const agePage = document.getElementById("agePage");
    const historyPage = document.getElementById("historyPage");
    const settingsPage = document.getElementById("settingsPage");

    const timeRows = document.getElementById("timeRows");
    const timeOperation = document.getElementById("timeOperation");
    const addTimeRowButton = document.getElementById("addTimeRow");
    const timeResult = document.getElementById("timeResult");
    const timeResultDetails = document.getElementById("timeResultDetails");
    const copyTimeResultButton = document.getElementById("copyTimeResult");
    const clearTimeCalculatorButton = document.getElementById("clearTimeCalculator");
    const timeError = document.getElementById("timeError");

    let expression = "";
    let result = "0";
    let justCalculated = false;
    let scientificMode = false;

    let angleMode = readStorage(ANGLE_KEY, "DEG");
    let soundEnabled = readStorage(SOUND_KEY, "true") !== "false";
    let vibrationEnabled = readStorage(VIBRATION_KEY, "true") !== "false";

    if (currentDate) {
        currentDate.textContent = new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    // ==========================================
    // HISTORY
    // ==========================================

    function getHistory() {
        try {
            const history = JSON.parse(readStorage(HISTORY_KEY, "[]"));
            return Array.isArray(history) ? history : [];
        } catch (error) {
            return [];
        }
    }

    function saveHistory(calculation, answer, type = "Basic") {
        const history = getHistory();

        history.unshift({
            id: Date.now().toString() + Math.random().toString(16).slice(2),
            expression: String(calculation),
            result: String(answer),
            date: new Date().toLocaleString("en-IN"),
            type: type
        });

        writeStorage(HISTORY_KEY, JSON.stringify(history.slice(0, 500)));

        if (historyPage && !historyPage.hidden) {
            renderHistory();
        }
    }

    function renderHistory() {
        const list = document.getElementById("historyList");
        const empty = document.getElementById("historyEmpty");
        const filter = document.getElementById("historyFilter");
        const count = document.getElementById("historyCount");

        if (!list || !empty) return;

        const allHistory = getHistory();
        const selected = filter ? filter.value : "all";

        const filtered = selected === "all"
            ? allHistory
            : allHistory.filter(item => item.type === selected);

        list.innerHTML = "";

        if (count) {
            count.textContent = filtered.length + (
                filtered.length === 1 ? " record" : " records"
            );
        }

        empty.hidden = filtered.length !== 0;
        list.hidden = filtered.length === 0;

        filtered.forEach(item => {
            const card = document.createElement("div");
            card.className = "history-item";

            const top = document.createElement("div");
            top.className = "history-item-top";

            const type = document.createElement("span");
            type.className = "history-type";
            type.textContent = item.type || "Basic";

            const date = document.createElement("span");
            date.className = "history-date";
            date.textContent = item.date || "";

            top.append(type, date);

            const calculation = document.createElement("div");
            calculation.className = "history-expression";
            calculation.textContent = item.expression;

            const answer = document.createElement("div");
            answer.className = "history-result";
            answer.textContent = "= " + item.result;

            const actions = document.createElement("div");
            actions.className = "history-actions";

            const copyButton = document.createElement("button");
            copyButton.type = "button";
            copyButton.textContent = "Copy";

            copyButton.addEventListener("click", async () => {
                try {
                    await copyText(item.expression + " = " + item.result);
                    copyButton.textContent = "Copied!";
                    setTimeout(() => copyButton.textContent = "Copy", 1200);
                } catch (error) {
                    alert("Unable to copy.");
                }
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", () => {
                const updated = getHistory().filter(entry => entry.id !== item.id);
                writeStorage(HISTORY_KEY, JSON.stringify(updated));
                renderHistory();
            });

            actions.append(copyButton, deleteButton);
            card.append(top, calculation, answer, actions);
            list.appendChild(card);
        });
    }

    const historyFilter = document.getElementById("historyFilter");
    if (historyFilter) {
        historyFilter.addEventListener("change", renderHistory);
    }

    const clearHistoryButton = document.getElementById("clearHistory");
    if (clearHistoryButton) {
        clearHistoryButton.addEventListener("click", () => {
            if (!getHistory().length) return;

            if (confirm("Delete all calculation history?")) {
                writeStorage(HISTORY_KEY, "[]");
                renderHistory();
            }
        });
    }

    // ==========================================
    // SOUND AND VIBRATION
    // ==========================================

    function playSound() {
        if (!soundEnabled) return;

        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) return;

            const audio = new AudioContextClass();
            const oscillator = audio.createOscillator();
            const gain = audio.createGain();

            oscillator.type = "sine";
            oscillator.frequency.value = 550;
            gain.gain.value = 0.025;

            oscillator.connect(gain);
            gain.connect(audio.destination);
            oscillator.start();
            oscillator.stop(audio.currentTime + 0.04);
            oscillator.onended = () => audio.close();
        } catch (error) {
            // Sound is optional.
        }
    }

    function vibrate() {
        if (vibrationEnabled && navigator.vibrate) {
            navigator.vibrate(15);
        }
    }

    function buttonFeedback() {
        playSound();
        vibrate();
    }

    // ==========================================
    // SAFE SCIENTIFIC EXPRESSION PARSER
    // ==========================================

    function calculateFunction(name, value) {
        let angle = value;

        if (angleMode === "DEG") {
            angle = value * Math.PI / 180;
        }

        switch (name) {
            case "sin":
                return Math.sin(angle);
            case "cos":
                return Math.cos(angle);
            case "tan":
                if (Math.abs(Math.cos(angle)) < 1e-12) {
                    throw new Error("Undefined tangent");
                }
                return Math.tan(angle);
            case "log":
                if (value <= 0) throw new Error("Invalid logarithm");
                return Math.log10(value);
            case "ln":
                if (value <= 0) throw new Error("Invalid logarithm");
                return Math.log(value);
            case "sqrt":
                if (value < 0) throw new Error("Invalid square root");
                return Math.sqrt(value);
            default:
                throw new Error("Unknown function");
        }
    }

    function calculateExpression(input) {
        const cleanInput = input.replace(/\s/g, "");
        const tokens = cleanInput.match(
            /[A-Za-z]+|(?:\d+\.?\d*|\.\d+)|[()+\-*\/%^]/g
        );

        if (!tokens || tokens.join("") !== cleanInput) {
            throw new Error("Invalid expression");
        }

        let position = 0;

        function parseExpression() {
            return parseAdditive();
        }

        function parseAdditive() {
            let value = parseMultiplicative();

            while (tokens[position] === "+" || tokens[position] === "-") {
                const operator = tokens[position++];
                const right = parseMultiplicative();
                value = operator === "+" ? value + right : value - right;
            }

            return value;
        }

        function parseMultiplicative() {
            let value = parseUnary();

            while (tokens[position] === "*" || tokens[position] === "/") {
                const operator = tokens[position++];
                const right = parseUnary();

                if (operator === "/" && right === 0) {
                    throw new Error("Cannot divide by zero");
                }

                value = operator === "/" ? value / right : value * right;
            }

            return value;
        }

        function parseUnary() {
            if (tokens[position] === "+") {
                position++;
                return parseUnary();
            }

            if (tokens[position] === "-") {
                position++;
                return -parseUnary();
            }

            return parsePower();
        }

        function parsePower() {
            let value = parsePrimary();

            if (tokens[position] === "^") {
                position++;
                value = Math.pow(value, parseUnary());
            }

            return value;
        }

        function parsePrimary() {
            let value;
            const token = tokens[position];

            if (token === "(") {
                position++;
                value = parseExpression();

                if (tokens[position] !== ")") {
                    throw new Error("Missing bracket");
                }

                position++;
            } else if (token && /^(?:\d+\.?\d*|\.\d+)$/.test(token)) {
                position++;
                value = Number(token);
            } else if (token && /^[A-Za-z]+$/.test(token)) {
                position++;
                const name = token.toLowerCase();

                if (name === "pi") {
                    value = Math.PI;
                } else if (name === "e") {
                    value = Math.E;
                } else {
                    if (tokens[position] !== "(") {
                        throw new Error("Function bracket missing");
                    }

                    position++;
                    const argument = parseExpression();

                    if (tokens[position] !== ")") {
                        throw new Error("Missing bracket");
                    }

                    position++;
                    value = calculateFunction(name, argument);
                }
            } else {
                throw new Error("Invalid number");
            }

            while (tokens[position] === "%") {
                position++;
                value /= 100;
            }

            return value;
        }

        const answer = parseExpression();

        if (position !== tokens.length || !Number.isFinite(answer)) {
            throw new Error("Invalid result");
        }

        return cleanNumber(answer);
    }

    // ==========================================
    // BASIC AND SCIENTIFIC CALCULATOR
    // ==========================================

    function updateDisplay() {
        const text = expression || "0";

        if (expressionDisplay) expressionDisplay.textContent = text;
        if (scientificExpression) scientificExpression.textContent = text;
        if (resultDisplay) resultDisplay.textContent = result;
        if (scientificResult) scientificResult.textContent = result;

        [resultDisplay, scientificResult].forEach(display => {
            if (!display) return;

            display.style.fontSize = display.textContent.length > 12
                ? "clamp(28px, 7vw, 45px)"
                : "";
        });
    }

    function clearCalculator() {
        expression = "";
        result = "0";
        justCalculated = false;
        updateDisplay();
    }

    function deleteLast() {
        justCalculated = false;
        expression = expression.slice(0, -1);
        result = expression || "0";
        updateDisplay();
    }

    function addValue(value) {
        const operators = ["+", "-", "*", "/", "^"];

        if (justCalculated) {
            if (!operators.includes(value) && value !== "%") {
                expression = "";
                result = "0";
            }
            justCalculated = false;
        }

        const last = expression.slice(-1);

        if (operators.includes(value)) {
            if (!expression && value !== "-") return;

            if (operators.includes(last)) {
                expression = expression.slice(0, -1);
            }
        }

        if (value === ".") {
            const currentNumber = expression.split(/[+\-*/^()%]/).pop();

            if (currentNumber.includes(".")) return;
            if (!currentNumber) expression += "0";
        }

        if (value === "%") {
            if (!expression || /[+\-*/^%]$/.test(expression)) return;
        }

        expression += value;
        result = expression;
        updateDisplay();
    }

    function addFunction(name) {
        if (justCalculated) {
            expression = "";
            result = "0";
            justCalculated = false;
        }

        expression += name + "(";
        result = expression;
        updateDisplay();
    }

    function squareNumber() {
        if (!expression) return;
        expression += "^2";
        result = expression;
        justCalculated = false;
        updateDisplay();
    }

    function toggleSign() {
        if (!expression) return;

        if (justCalculated) {
            expression = String(-Number(expression));
            result = formatNumber(Number(expression));
            justCalculated = false;
        } else {
            expression = expression.startsWith("-")
                ? expression.substring(1)
                : "-" + expression;

            result = expression;
        }

        updateDisplay();
    }

    function calculate() {
        if (!expression) return;

        try {
            const calculation = expression;
            const answer = calculateExpression(calculation);
            const formatted = formatNumber(answer);

            saveHistory(
                calculation,
                formatted,
                scientificMode ? "Scientific" : "Basic"
            );

            expression = String(answer);
            result = formatted;
            justCalculated = true;
            updateDisplay();
        } catch (error) {
            result = "Error";
            justCalculated = false;
            updateDisplay();
            console.warn("Calculation error:", error.message);
        }
    }

    function handleButton(button) {
        const value = button.dataset.value;
        const action = button.dataset.action;
        const functionName = button.dataset.function;

        buttonFeedback();

        if (value !== undefined) addValue(value);
        if (functionName) addFunction(functionName);

        switch (action) {
            case "clear":
                clearCalculator();
                break;
            case "delete":
                deleteLast();
                break;
            case "calculate":
                calculate();
                break;
            case "sign":
                toggleSign();
                break;
            case "square":
                squareNumber();
                break;
        }
    }

    [buttons, scientificButtons].forEach(container => {
        if (!container) return;

        container.addEventListener("click", event => {
            const button = event.target.closest("button");
            if (button) handleButton(button);
        });
    });

    function updateAngleMode() {
        if (angleButton) {
            angleButton.textContent = angleMode;
            angleButton.dataset.mode = angleMode;
        }

        const settingsAngleButton = document.getElementById("settingsAngleButton");
        if (settingsAngleButton) settingsAngleButton.textContent = angleMode;
    }

    if (angleButton) {
        angleButton.addEventListener("click", () => {
            buttonFeedback();
            angleMode = angleMode === "DEG" ? "RAD" : "DEG";
            writeStorage(ANGLE_KEY, angleMode);
            updateAngleMode();
        });
    }

    // ==========================================
    // TIME CALCULATOR
    // ==========================================

    const MAX_TIME_ROWS = 100;
    let lastTimeCalculation = null;

    function padTime(number) {
        return String(number).padStart(2, "0");
    }

    function formatTime(totalMinutes) {
        const negative = totalMinutes < 0;
        const absolute = Math.abs(totalMinutes);
        const hours = Math.floor(absolute / 60);
        const minutes = absolute % 60;

        return (negative ? "-" : "") + padTime(hours) + ":" + padTime(minutes);
    }

    function getTimeDescription(totalMinutes) {
        const absolute = Math.abs(totalMinutes);
        const hours = Math.floor(absolute / 60);
        const minutes = absolute % 60;
        const parts = [];

        if (hours) parts.push(hours + (hours === 1 ? " hour" : " hours"));
        if (minutes) parts.push(minutes + (minutes === 1 ? " minute" : " minutes"));

        return (totalMinutes < 0 ? "Minus " : "") +
            (parts.length ? parts.join(" and ") : "0 minutes");
    }

    function createTimeRow(hours = 0, minutes = 0) {
        const row = document.createElement("div");
        row.className = "time-row";

        const number = document.createElement("span");
        number.className = "time-row-number";

        const hoursGroup = document.createElement("div");
        hoursGroup.className = "time-input-group";

        const hoursLabel = document.createElement("label");
        hoursLabel.textContent = "Hours";

        const hoursInput = document.createElement("input");
        hoursInput.type = "number";
        hoursInput.className = "time-hours";
        hoursInput.min = "0";
        hoursInput.step = "1";
        hoursInput.inputMode = "numeric";
        hoursInput.value = hours;

        hoursGroup.append(hoursLabel, hoursInput);

        const colon = document.createElement("span");
        colon.className = "time-colon";
        colon.textContent = ":";

        const minutesGroup = document.createElement("div");
        minutesGroup.className = "time-input-group";

        const minutesLabel = document.createElement("label");
        minutesLabel.textContent = "Minutes";

        const minutesInput = document.createElement("input");
        minutesInput.type = "number";
        minutesInput.className = "time-minutes";
        minutesInput.min = "0";
        minutesInput.max = "59";
        minutesInput.step = "1";
        minutesInput.inputMode = "numeric";
        minutesInput.value = minutes;

        minutesGroup.append(minutesLabel, minutesInput);

        const remove = document.createElement("button");
        remove.className = "remove-time-row";
        remove.type = "button";
        remove.textContent = "×";
        remove.setAttribute("aria-label", "Remove time");

        row.append(number, hoursGroup, colon, minutesGroup, remove);
        return row;
    }

    function updateTimeRowNumbers() {
        if (!timeRows) return;

        const rows = timeRows.querySelectorAll(".time-row");

        rows.forEach((row, index) => {
            const number = row.querySelector(".time-row-number");
            const remove = row.querySelector(".remove-time-row");

            if (number) number.textContent = index + 1;
            if (remove) remove.disabled = rows.length <= 1;
        });
    }

    function getTimeValues() {
        const rows = timeRows.querySelectorAll(".time-row");
        if (!rows.length) throw new Error("Add at least one time entry.");

        return Array.from(rows).map((row, index) => {
            const hoursText = row.querySelector(".time-hours").value.trim();
            const minutesText = row.querySelector(".time-minutes").value.trim();

            const hours = hoursText === "" ? 0 : Number(hoursText);
            const minutes = minutesText === "" ? 0 : Number(minutesText);

            if (!Number.isSafeInteger(hours) || hours < 0) {
                throw new Error("Entry " + (index + 1) + ": Enter valid hours.");
            }

            if (!Number.isInteger(minutes) || minutes < 0 || minutes > 59) {
                throw new Error("Entry " + (index + 1) + ": Minutes must be between 0 and 59.");
            }

            return hours * 60 + minutes;
        });
    }

    function updateTimeCalculation() {
        if (!timeRows || !timeResult) return;

        try {
            const values = getTimeValues();
            const operation = timeOperation.value;

            let total = 0;

            if (operation === "subtract") {
                total = values[0];

                for (let index = 1; index < values.length; index++) {
                    total -= values[index];
                }
            } else {
                total = values.reduce((sum, value) => sum + value, 0);
            }

            if (!Number.isSafeInteger(total)) {
                throw new Error("The total time is too large.");
            }

            const formatted = formatTime(total);
            const description = getTimeDescription(total);

            timeResult.textContent = formatted;
            timeResultDetails.textContent = description;
            timeError.textContent = "";

            const operator = operation === "subtract" ? " − " : " + ";

            lastTimeCalculation = {
                expression: values.map(formatTime).join(operator),
                result: formatted
            };
        } catch (error) {
            timeResult.textContent = "--:--";
            timeResultDetails.textContent = "Please check your entries.";
            timeError.textContent = error.message;
            lastTimeCalculation = null;
        }
    }

    if (addTimeRowButton) {
        addTimeRowButton.addEventListener("click", () => {
            buttonFeedback();

            if (timeRows.querySelectorAll(".time-row").length >= MAX_TIME_ROWS) {
                timeError.textContent = "Maximum 100 time entries allowed.";
                return;
            }

            const row = createTimeRow();
            timeRows.appendChild(row);
            updateTimeRowNumbers();
            updateTimeCalculation();
            row.querySelector(".time-hours").focus();
        });
    }

    if (timeRows) {
        timeRows.addEventListener("click", event => {
            const remove = event.target.closest(".remove-time-row");
            if (!remove) return;

            buttonFeedback();

            if (timeRows.querySelectorAll(".time-row").length <= 1) {
                timeError.textContent = "At least one time entry is required.";
                return;
            }

            remove.closest(".time-row").remove();
            updateTimeRowNumbers();
            updateTimeCalculation();
        });

        timeRows.addEventListener("input", event => {
            if (
                event.target.classList.contains("time-hours") ||
                event.target.classList.contains("time-minutes")
            ) {
                updateTimeCalculation();
            }
        });
    }

    if (timeOperation) {
        timeOperation.addEventListener("change", () => {
            buttonFeedback();
            updateTimeCalculation();
        });
    }

    if (copyTimeResultButton) {
        copyTimeResultButton.addEventListener("click", async () => {
            buttonFeedback();
            updateTimeCalculation();

            if (!lastTimeCalculation) return;

            try {
                await copyText(lastTimeCalculation.result);
                saveHistory(lastTimeCalculation.expression, lastTimeCalculation.result, "Time");
                showCopyFeedback(copyTimeResultButton);
            } catch (error) {
                timeError.textContent = "Unable to copy. Please try again.";
            }
        });
    }

    if (clearTimeCalculatorButton) {
        clearTimeCalculatorButton.addEventListener("click", () => {
            buttonFeedback();
            timeRows.innerHTML = "";
            timeRows.appendChild(createTimeRow());
            timeOperation.value = "add";
            updateTimeRowNumbers();
            updateTimeCalculation();
        });
    }

    updateTimeRowNumbers();
    updateTimeCalculation();

    // ==========================================
    // DATE CALCULATOR
    // ==========================================

    const dateMode = document.getElementById("dateMode");
    const dateStart = document.getElementById("dateStart");
    const dateEnd = document.getElementById("dateEnd");
    const dateEndGroup = document.getElementById("dateEndGroup");
    const dateAmountGroup = document.getElementById("dateAmountGroup");
    const dateDays = document.getElementById("dateDays");
    const dateMonths = document.getElementById("dateMonths");
    const dateYears = document.getElementById("dateYears");
    const dateResult = document.getElementById("dateResult");
    const dateResultDetails = document.getElementById("dateResultDetails");
    const dateError = document.getElementById("dateError");

    let lastDateCalculation = null;

    function updateDateMode() {
        const differenceMode = dateMode.value === "difference";

        dateEndGroup.hidden = !differenceMode;
        dateAmountGroup.hidden = differenceMode;

        calculateDate();
    }

    function addMonthsClamped(date, months) {
        const originalDay = date.getDate();
        const resultDate = new Date(date.getFullYear(), date.getMonth() + months, 1);
        const lastDay = new Date(
            resultDate.getFullYear(),
            resultDate.getMonth() + 1,
            0
        ).getDate();

        resultDate.setDate(Math.min(originalDay, lastDay));
        return resultDate;
    }

    function calculateDate() {
        if (!dateStart || !dateStart.value) {
            dateResult.textContent = "Select a date";
            dateResultDetails.textContent = "Your result will appear here.";
            dateError.textContent = "";
            lastDateCalculation = null;
            return;
        }

        const start = parseISODate(dateStart.value);
        if (!start) return;

        try {
            let expressionText = "";
            let answer = "";
            let details = "";

            if (dateMode.value === "difference") {
                const end = parseISODate(dateEnd.value);

                if (!end) {
                    dateResult.textContent = "Select end date";
                    dateResultDetails.textContent = "Choose the second date.";
                    lastDateCalculation = null;
                    return;
                }

                const difference = Math.abs(daysBetween(start, end));
                const weeks = Math.floor(difference / 7);
                const remainingDays = difference % 7;

                answer = formatNumber(difference) + " days";
                details = weeks + " weeks and " + remainingDays + " days";

                expressionText = formatDate(start) + " to " + formatDate(end);
            } else {
                const days = Number(dateDays.value || 0);
                const months = Number(dateMonths.value || 0);
                const years = Number(dateYears.value || 0);

                if (
                    !Number.isSafeInteger(days) || days < 0 ||
                    !Number.isSafeInteger(months) || months < 0 ||
                    !Number.isSafeInteger(years) || years < 0
                ) {
                    throw new Error("Enter valid non-negative whole numbers.");
                }

                const direction = dateMode.value === "subtract" ? -1 : 1;
                let calculated = new Date(start);

                calculated = addMonthsClamped(
                    calculated,
                    direction * (years * 12 + months)
                );

                calculated.setDate(calculated.getDate() + direction * days);

                answer = formatDate(calculated);
                details = "Starting date: " + formatDate(start);

                expressionText = formatDate(start) +
                    (direction > 0 ? " + " : " − ") +
                    years + " years, " + months + " months, " + days + " days";
            }

            dateResult.textContent = answer;
            dateResultDetails.textContent = details;
            dateError.textContent = "";

            lastDateCalculation = {
                expression: expressionText,
                result: answer
            };
        } catch (error) {
            dateResult.textContent = "Error";
            dateResultDetails.textContent = "";
            dateError.textContent = error.message;
            lastDateCalculation = null;
        }
    }

    [dateMode, dateStart, dateEnd, dateDays, dateMonths, dateYears].forEach(element => {
        if (!element) return;

        element.addEventListener("input", () => {
            if (element === dateMode) updateDateMode();
            else calculateDate();
        });

        element.addEventListener("change", () => {
            if (element === dateMode) updateDateMode();
            else calculateDate();
        });
    });

    document.getElementById("copyDateResult").addEventListener("click", async event => {
        if (!lastDateCalculation) return;

        try {
            await copyText(lastDateCalculation.expression + " = " + lastDateCalculation.result);
            saveHistory(lastDateCalculation.expression, lastDateCalculation.result, "Date");
            showCopyFeedback(event.currentTarget);
        } catch (error) {
            dateError.textContent = "Unable to copy.";
        }
    });

    document.getElementById("clearDateCalculator").addEventListener("click", () => {
        dateStart.value = "";
        dateEnd.value = "";
        dateDays.value = "0";
        dateMonths.value = "0";
        dateYears.value = "0";
        dateMode.value = "difference";
        updateDateMode();
    });

    // ==========================================
    // UNIT CONVERTER
    // ==========================================

    const unitDefinitions = {
        length: {
            "Millimeter (mm)": 0.001,
            "Centimeter (cm)": 0.01,
            "Meter (m)": 1,
            "Kilometer (km)": 1000,
            "Inch (in)": 0.0254,
            "Foot (ft)": 0.3048,
            "Yard (yd)": 0.9144,
            "Mile (mi)": 1609.344
        },
        weight: {
            "Milligram (mg)": 0.000001,
            "Gram (g)": 0.001,
            "Kilogram (kg)": 1,
            "Metric Ton (t)": 1000,
            "Ounce (oz)": 0.028349523125,
            "Pound (lb)": 0.45359237
        },
        area: {
            "Square Meter (m²)": 1,
            "Square Kilometer (km²)": 1000000,
            "Square Centimeter (cm²)": 0.0001,
            "Hectare (ha)": 10000,
            "Acre": 4046.8564224,
            "Square Foot (ft²)": 0.09290304
        },
        volume: {
            "Milliliter (ml)": 0.001,
            "Liter (L)": 1,
            "Cubic Meter (m³)": 1000,
            "Teaspoon (US)": 0.00492892159375,
            "Tablespoon (US)": 0.01478676478125,
            "Cup (US)": 0.2365882365,
            "Gallon (US)": 3.785411784
        },
        speed: {
            "Meter/second (m/s)": 1,
            "Kilometer/hour (km/h)": 1 / 3.6,
            "Mile/hour (mph)": 0.44704,
            "Knot (kn)": 0.514444
        },
        time: {
            "Millisecond (ms)": 0.001,
            "Second (s)": 1,
            "Minute (min)": 60,
            "Hour (h)": 3600,
            "Day": 86400,
            "Week": 604800
        },
        data: {
            "Bit (b)": 0.125,
            "Byte (B)": 1,
            "Kilobyte (KB)": 1000,
            "Megabyte (MB)": 1000000,
            "Gigabyte (GB)": 1000000000,
            "Terabyte (TB)": 1000000000000,
            "Kibibyte (KiB)": 1024,
            "Mebibyte (MiB)": 1048576,
            "Gibibyte (GiB)": 1073741824
        }
    };

    const unitCategory = document.getElementById("unitCategory");
    const unitFrom = document.getElementById("unitFrom");
    const unitTo = document.getElementById("unitTo");
    const unitFromValue = document.getElementById("unitFromValue");
    const unitToValue = document.getElementById("unitToValue");
    const unitResult = document.getElementById("unitResult");
    const unitResultDetails = document.getElementById("unitResultDetails");
    const unitError = document.getElementById("unitError");

    let lastUnitCalculation = null;

    function fillUnitOptions() {
        const category = unitCategory.value;
        const units = category === "temperature"
            ? ["Celsius (°C)", "Fahrenheit (°F)", "Kelvin (K)"]
            : Object.keys(unitDefinitions[category]);

        unitFrom.innerHTML = "";
        unitTo.innerHTML = "";

        units.forEach((unit, index) => {
            const optionA = new Option(unit, unit);
            const optionB = new Option(unit, unit);

            unitFrom.add(optionA);
            unitTo.add(optionB);
        });

        if (units.length > 1) unitTo.selectedIndex = 1;

        calculateUnit();
    }

    function convertTemperature(value, from, to) {
        let celsius;

        if (from.startsWith("Celsius")) celsius = value;
        else if (from.startsWith("Fahrenheit")) celsius = (value - 32) * 5 / 9;
        else celsius = value - 273.15;

        if (to.startsWith("Celsius")) return celsius;
        if (to.startsWith("Fahrenheit")) return celsius * 9 / 5 + 32;
        return celsius + 273.15;
    }

    function calculateUnit() {
        const value = Number(unitFromValue.value);

        if (unitFromValue.value.trim() === "" || !Number.isFinite(value)) {
            unitResult.textContent = "--";
            unitToValue.value = "";
            lastUnitCalculation = null;
            return;
        }

        const from = unitFrom.value;
        const to = unitTo.value;

        let converted;

        if (unitCategory.value === "temperature") {
            converted = convertTemperature(value, from, to);
        } else {
            const definitions = unitDefinitions[unitCategory.value];
            converted = value * definitions[from] / definitions[to];
        }

        if (!Number.isFinite(converted)) {
            unitError.textContent = "Unable to convert this value.";
            return;
        }

        converted = cleanNumber(converted);

        const formatted = formatNumber(converted);
        unitToValue.value = formatted;
        unitResult.textContent = formatted;
        unitResultDetails.textContent = formatNumber(value) + " " + from +
            " = " + formatted + " " + to;
        unitError.textContent = "";

        lastUnitCalculation = {
            expression: formatNumber(value) + " " + from + " to " + to,
            result: formatted + " " + to
        };
    }

    unitCategory.addEventListener("change", fillUnitOptions);
    unitFrom.addEventListener("change", calculateUnit);
    unitTo.addEventListener("change", calculateUnit);
    unitFromValue.addEventListener("input", calculateUnit);

    document.getElementById("swapUnits").addEventListener("click", () => {
        const oldFrom = unitFrom.value;
        unitFrom.value = unitTo.value;
        unitTo.value = oldFrom;
        calculateUnit();
    });

    document.getElementById("copyUnitResult").addEventListener("click", async event => {
        if (!lastUnitCalculation) return;

        try {
            await copyText(lastUnitCalculation.expression + " = " + lastUnitCalculation.result);
            saveHistory(lastUnitCalculation.expression, lastUnitCalculation.result, "Unit");
            showCopyFeedback(event.currentTarget);
        } catch (error) {
            unitError.textContent = "Unable to copy.";
        }
    });

    document.getElementById("clearUnitConverter").addEventListener("click", () => {
        unitFromValue.value = "0";
        calculateUnit();
    });

    fillUnitOptions();

    // ==========================================
    // PERCENTAGE CALCULATOR
    // ==========================================

    const percentageMode = document.getElementById("percentageMode");
    const percentageValueOne = document.getElementById("percentageValueOne");
    const percentageValueTwo = document.getElementById("percentageValueTwo");
    const percentageValueThree = document.getElementById("percentageValueThree");
    const percentageLabelOne = document.getElementById("percentageLabelOne");
    const percentageLabelTwo = document.getElementById("percentageLabelTwo");
    const percentageThirdGroup = document.getElementById("percentageThirdGroup");
    const percentageResult = document.getElementById("percentageResult");
    const percentageDetails = document.getElementById("percentageDetails");
    const percentageError = document.getElementById("percentageError");

    let lastPercentageCalculation = null;

    function updatePercentageLabels() {
        const mode = percentageMode.value;

        percentageThirdGroup.hidden = mode !== "change" && mode !== "difference";

        if (mode === "of") {
            percentageLabelOne.textContent = "Percentage (%)";
            percentageLabelTwo.textContent = "Number";
        } else if (mode === "is") {
            percentageLabelOne.textContent = "Value";
            percentageLabelTwo.textContent = "Total";
        } else {
            percentageLabelOne.textContent = "Original Value";
            percentageLabelTwo.textContent = "New Value";
            document.querySelector("#percentageThirdGroup label").textContent =
                mode === "change" ? "Optional reference value" : " ";
        }

        calculatePercentage();
    }

    function calculatePercentage() {
        const mode = percentageMode.value;
        const a = Number(percentageValueOne.value);
        const b = Number(percentageValueTwo.value);
        const c = Number(percentageValueThree.value);

        if (percentageValueOne.value === "" || percentageValueTwo.value === "") {
            percentageResult.textContent = "0";
            percentageDetails.textContent = "Enter values to calculate.";
            lastPercentageCalculation = null;
            percentageError.textContent = "";
            return;
        }

        if (!Number.isFinite(a) || !Number.isFinite(b)) {
            percentageError.textContent = "Enter valid numbers.";
            return;
        }

        let answer;
        let expressionText;
        let details;

        if (mode === "of") {
            answer = a / 100 * b;
            expressionText = a + "% of " + b;
            details = a + "% × " + b;
        } else if (mode === "is") {
            if (b === 0) {
                percentageError.textContent = "Total cannot be zero.";
                return;
            }

            answer = a / b * 100;
            expressionText = a + " is what percentage of " + b;
            details = formatNumber(a) + " is " + formatNumber(answer) + "% of " + formatNumber(b);
        } else {
            if (percentageValueThree.value === "") {
                percentageError.textContent = "Enter the new value.";
                return;
            }

            if (!Number.isFinite(c)) {
                percentageError.textContent = "Enter a valid new value.";
                return;
            }

            if (mode === "change") {
                if (a === 0) {
                    percentageError.textContent = "Original value cannot be zero.";
                    return;
                }

                answer = (c - a) / Math.abs(a) * 100;
                expressionText = "Percentage change from " + a + " to " + c;
                details = answer >= 0
                    ? "Increase of " + formatNumber(Math.abs(answer)) + "%"
                    : "Decrease of " + formatNumber(Math.abs(answer)) + "%";
            } else {
                const average = (Math.abs(a) + Math.abs(c)) / 2;

                if (average === 0) {
                    percentageError.textContent = "Both values cannot be zero.";
                    return;
                }

                answer = Math.abs(a - c) / average * 100;
                expressionText = "Percentage difference between " + a + " and " + c;
                details = "Difference: " + formatNumber(Math.abs(a - c));
            }
        }

        answer = cleanNumber(answer);
        percentageResult.textContent = formatNumber(answer) +
            (mode === "is" || mode === "change" || mode === "difference" ? "%" : "");
        percentageDetails.textContent = details;
        percentageError.textContent = "";

        lastPercentageCalculation = {
            expression: expressionText,
            result: percentageResult.textContent
        };
    }

    [percentageMode, percentageValueOne, percentageValueTwo, percentageValueThree].forEach(element => {
        element.addEventListener("input", () => {
            if (element === percentageMode) updatePercentageLabels();
            else calculatePercentage();
        });

        element.addEventListener("change", () => {
            if (element === percentageMode) updatePercentageLabels();
            else calculatePercentage();
        });
    });

    document.getElementById("copyPercentageResult").addEventListener("click", async event => {
        if (!lastPercentageCalculation) return;

        try {
            await copyText(lastPercentageCalculation.expression + " = " + lastPercentageCalculation.result);
            saveHistory(lastPercentageCalculation.expression, lastPercentageCalculation.result, "Percentage");
            showCopyFeedback(event.currentTarget);
        } catch (error) {
            percentageError.textContent = "Unable to copy.";
        }
    });

    document.getElementById("clearPercentageCalculator").addEventListener("click", () => {
        percentageValueOne.value = "";
        percentageValueTwo.value = "";
        percentageValueThree.value = "";
        calculatePercentage();
    });

    updatePercentageLabels();

    // ==========================================
    // AGE CALCULATOR
    // ==========================================

    const birthDate = document.getElementById("birthDate");
    const ageAsOf = document.getElementById("ageAsOf");
    const ageResult = document.getElementById("ageResult");
    const ageDetails = document.getElementById("ageDetails");
    const ageTotalDays = document.getElementById("ageTotalDays");
    const ageNextBirthday = document.getElementById("ageNextBirthday");
    const ageError = document.getElementById("ageError");

    let lastAgeCalculation = null;

    ageAsOf.value = getTodayISO();
    birthDate.max = getTodayISO();

    function calculateAge() {
        const birth = parseISODate(birthDate.value);
        const asOf = parseISODate(ageAsOf.value);

        if (!birth || !asOf) {
            ageResult.textContent = "--";
            ageDetails.textContent = "Select your date of birth.";
            ageTotalDays.textContent = "--";
            ageNextBirthday.textContent = "--";
            lastAgeCalculation = null;
            return;
        }

        if (birth > asOf) {
            ageError.textContent = "Date of birth cannot be after the calculation date.";
            ageResult.textContent = "Invalid date";
            lastAgeCalculation = null;
            return;
        }

        ageError.textContent = "";

        let years = asOf.getFullYear() - birth.getFullYear();
        let months = asOf.getMonth() - birth.getMonth();
        let days = asOf.getDate() - birth.getDate();

        if (days < 0) {
            months--;
            const previousMonthDays = new Date(
                asOf.getFullYear(),
                asOf.getMonth(),
                0
            ).getDate();

            days += previousMonthDays;
        }

        if (months < 0) {
            years--;
            months += 12;
        }

        const totalDays = daysBetween(birth, asOf);

        let nextBirthday = new Date(
            asOf.getFullYear(),
            birth.getMonth(),
            birth.getDate()
        );

        if (nextBirthday < asOf) {
            nextBirthday = new Date(
                asOf.getFullYear() + 1,
                birth.getMonth(),
                birth.getDate()
            );
        }

        const daysUntilBirthday = daysBetween(asOf, nextBirthday);

        ageResult.textContent = years + " years";
        ageDetails.textContent = months + " months and " + days + " days";
        ageTotalDays.textContent = formatNumber(totalDays);
        ageNextBirthday.textContent = formatNumber(daysUntilBirthday);

        lastAgeCalculation = {
            expression: "Age from " + formatDate(birth) + " to " + formatDate(asOf),
            result: years + " years, " + months + " months, " + days + " days"
        };
    }

    birthDate.addEventListener("change", calculateAge);
    ageAsOf.addEventListener("change", calculateAge);

    document.getElementById("copyAgeResult").addEventListener("click", async event => {
        if (!lastAgeCalculation) return;

        try {
            await copyText(lastAgeCalculation.expression + " = " + lastAgeCalculation.result);
            saveHistory(lastAgeCalculation.expression, lastAgeCalculation.result, "Age");
            showCopyFeedback(event.currentTarget);
        } catch (error) {
            ageError.textContent = "Unable to copy.";
        }
    });

    document.getElementById("clearAgeCalculator").addEventListener("click", () => {
        birthDate.value = "";
        ageAsOf.value = getTodayISO();
        calculateAge();
    });

    calculateAge();

    // ==========================================
    // SETTINGS
    // ==========================================

    const soundToggle = document.getElementById("soundToggle");
    const vibrationToggle = document.getElementById("vibrationToggle");

    soundToggle.checked = soundEnabled;
    vibrationToggle.checked = vibrationEnabled;

    soundToggle.addEventListener("change", () => {
        soundEnabled = soundToggle.checked;
        writeStorage(SOUND_KEY, String(soundEnabled));
    });

    vibrationToggle.addEventListener("change", () => {
        vibrationEnabled = vibrationToggle.checked;
        writeStorage(VIBRATION_KEY, String(vibrationEnabled));
    });

    // ==========================================
    // THEME
    // ==========================================

    function applyTheme(theme) {
        document.body.classList.toggle("light", theme === "light");
        document.body.classList.toggle("dark", theme !== "light");

        if (themeButton) {
            themeButton.textContent = theme === "dark" ? "☀" : "◐";
        }
    }

    function toggleTheme() {
        const current = readStorage(THEME_KEY, "dark");
        const next = current === "dark" ? "light" : "dark";

        writeStorage(THEME_KEY, next);
        applyTheme(next);
    }

    applyTheme(readStorage(THEME_KEY, "dark"));

    themeButton.addEventListener("click", toggleTheme);

    document.getElementById("settingsThemeButton").addEventListener("click", toggleTheme);

    document.getElementById("settingsAngleButton").addEventListener("click", () => {
        angleMode = angleMode === "DEG" ? "RAD" : "DEG";
        writeStorage(ANGLE_KEY, angleMode);
        updateAngleMode();
    });

    updateAngleMode();

    // ==========================================
    // SETTINGS API
    // ==========================================

    window.MATHIX_SETTINGS = {
        getSound: () => soundEnabled,
        setSound: enabled => {
            soundEnabled = Boolean(enabled);
            soundToggle.checked = soundEnabled;
            writeStorage(SOUND_KEY, String(soundEnabled));
        },
        getVibration: () => vibrationEnabled,
        setVibration: enabled => {
            vibrationEnabled = Boolean(enabled);
            vibrationToggle.checked = vibrationEnabled;
            writeStorage(VIBRATION_KEY, String(vibrationEnabled));
        },
        getHistory: getHistory,
        clearHistory: () => {
            writeStorage(HISTORY_KEY, "[]");
            renderHistory();
        },
        getAngleMode: () => angleMode,
        setAngleMode: mode => {
            if (mode !== "DEG" && mode !== "RAD") return;
            angleMode = mode;
            writeStorage(ANGLE_KEY, angleMode);
            updateAngleMode();
        }
    };

    // ==========================================
    // NAVIGATION
    // ==========================================

    const pageMap = {
        home: calculatorPage,
        basic: calculatorPage,
        scientific: scientificPage,
        time: timePage,
        date: datePage,
        converter: converterPage,
        percentage: percentagePage,
        age: agePage,
        history: historyPage,
        settings: settingsPage
    };

    const navItems = document.querySelectorAll(".nav-item");

    navItems.forEach(item => {
        item.addEventListener("click", () => {
            const page = item.dataset.page;

            navItems.forEach(nav => nav.classList.remove("active"));
            item.classList.add("active");

            Object.entries(pageMap).forEach(([key, element]) => {
                if (element) {
                    element.hidden = key !== page &&
                        !(page === "home" && key === "basic");
                }
            });

            if (page === "home") {
                calculatorPage.hidden = false;
            }

            if (pageTitle) {
                pageTitle.textContent = item.textContent.trim();
            }

            scientificMode = page === "scientific";

            if (sidebar) sidebar.classList.remove("open");

            if (page === "history") renderHistory();

            updateDisplay();
            updateTimeCalculation();
        });
    });

    // ==========================================
    // MOBILE MENU
    // ==========================================

    if (menuButton && sidebar) {
        menuButton.addEventListener("click", () => {
            sidebar.classList.toggle("open");
        });

        document.addEventListener("click", event => {
            if (
                window.innerWidth <= 768 &&
                sidebar.classList.contains("open") &&
                !sidebar.contains(event.target) &&
                !menuButton.contains(event.target)
            ) {
                sidebar.classList.remove("open");
            }
        });
    }

    // ==========================================
    // KEYBOARD SUPPORT
    // ==========================================

    document.addEventListener("keydown", event => {
        const target = event.target;

        if (
            target &&
            (
                target.tagName === "INPUT" ||
                target.tagName === "TEXTAREA" ||
                target.tagName === "SELECT" ||
                target.isContentEditable
            )
        ) return;

        if (event.ctrlKey || event.altKey || event.metaKey) return;

        if (/^[0-9.]$/.test(event.key)) {
            addValue(event.key);
        } else if (["+", "-", "*", "/", "%", "(", ")", "^"].includes(event.key)) {
            addValue(event.key);
        } else if (event.key === "Enter" || event.key === "=") {
            event.preventDefault();
            calculate();
        } else if (event.key === "Backspace") {
            deleteLast();
        } else if (event.key === "Escape") {
            clearCalculator();
        }
    });

    // ==========================================
    // INITIALIZE
    // ==========================================

    updateDisplay();
    renderHistory();

    console.log("MATHIX Calculator initialized successfully.");

});
