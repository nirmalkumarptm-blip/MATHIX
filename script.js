```javascript
document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // ELEMENTS
    // ==========================================

    const sidebar = document.getElementById("sidebar");
    const menuButton = document.getElementById("menuButton");
    const themeButton = document.getElementById("themeButton");

    const expressionDisplay = document.getElementById("expression");
    const resultDisplay = document.getElementById("result");

    const scientificExpression = document.getElementById("scientificExpression");
    const scientificResult = document.getElementById("scientificResult");

    const buttons = document.getElementById("calculatorButtons");
    const scientificButtons = document.getElementById("scientificButtons");

    const calculatorPage = document.getElementById("calculatorPage");
    const scientificPage = document.getElementById("scientificPage");
    const timePage = document.getElementById("timePage");

    const angleButton = document.getElementById("angleButton");
    const pageTitle = document.getElementById("pageTitle");
    const currentDate = document.getElementById("currentDate");

    // TIME ELEMENTS

    const timeRows = document.getElementById("timeRows");
    const timeOperation = document.getElementById("timeOperation");
    const addTimeRowButton = document.getElementById("addTimeRow");
    const timeResult = document.getElementById("timeResult");
    const timeResultDetails = document.getElementById("timeResultDetails");
    const copyTimeResultButton = document.getElementById("copyTimeResult");
    const clearTimeCalculatorButton = document.getElementById("clearTimeCalculator");
    const timeError = document.getElementById("timeError");

    // ==========================================
    // STORAGE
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

    // ==========================================
    // STATE
    // ==========================================

    let expression = "";
    let result = "0";
    let justCalculated = false;
    let scientificMode = false;

    let angleMode = readStorage(ANGLE_KEY, "DEG");

    let soundEnabled = readStorage(SOUND_KEY, "true") !== "false";
    let vibrationEnabled = readStorage(VIBRATION_KEY, "true") !== "false";

    // ==========================================
    // DATE
    // ==========================================

    if (currentDate) {
        currentDate.textContent = new Date().toLocaleDateString(
            "en-IN",
            {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            }
        );
    }

    // ==========================================
    // NUMBER FORMAT
    // ==========================================

    function formatNumber(number) {
        if (!Number.isFinite(number)) {
            return "Error";
        }

        return Number(number).toLocaleString("en-IN", {
            maximumFractionDigits: 10
        });
    }

    // ==========================================
    // SAFE EXPRESSION PARSER
    // ==========================================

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

            while (
                tokens[position] === "+" ||
                tokens[position] === "-"
            ) {
                const operator = tokens[position++];
                const right = parseMultiplicative();

                value = operator === "+"
                    ? value + right
                    : value - right;
            }

            return value;
        }

        function parseMultiplicative() {

            let value = parseUnary();

            while (
                tokens[position] === "*" ||
                tokens[position] === "/"
            ) {
                const operator = tokens[position++];
                const right = parseUnary();

                if (operator === "/") {
                    if (right === 0) {
                        throw new Error("Cannot divide by zero");
                    }

                    value /= right;
                } else {
                    value *= right;
                }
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
                const exponent = parseUnary();
                value = Math.pow(value, exponent);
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

            } else if (
                token &&
                /^(?:\d+\.?\d*|\.\d+)$/.test(token)
            ) {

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

        if (position !== tokens.length) {
            throw new Error("Invalid expression");
        }

        if (!Number.isFinite(answer)) {
            throw new Error("Invalid result");
        }

        return Number(answer.toPrecision(12));
    }

    // ==========================================
    // SCIENTIFIC FUNCTIONS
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
                if (value <= 0) {
                    throw new Error("Invalid logarithm");
                }
                return Math.log10(value);

            case "ln":
                if (value <= 0) {
                    throw new Error("Invalid logarithm");
                }
                return Math.log(value);

            case "sqrt":
                if (value < 0) {
                    throw new Error("Invalid square root");
                }
                return Math.sqrt(value);

            default:
                throw new Error("Unknown function");
        }
    }

    // ==========================================
    // DISPLAY
    // ==========================================

    function updateDisplay() {

        const expressionText = expression || "0";

        if (expressionDisplay) {
            expressionDisplay.textContent = expressionText;
        }

        if (resultDisplay) {
            resultDisplay.textContent = result;
        }

        if (scientificExpression) {
            scientificExpression.textContent = expressionText;
        }

        if (scientificResult) {
            scientificResult.textContent = result;
        }

        [resultDisplay, scientificResult].forEach((display) => {

            if (!display) return;

            display.style.fontSize =
                display.textContent.length > 12
                    ? "clamp(28px, 7vw, 45px)"
                    : "";
        });
    }

    // ==========================================
    // HISTORY
    // ==========================================

    function getHistory() {

        try {
            const history = JSON.parse(
                localStorage.getItem(HISTORY_KEY) || "[]"
            );

            return Array.isArray(history) ? history : [];

        } catch (error) {
            return [];
        }
    }

    function saveHistory(calculation, answer, type = null) {

        const history = getHistory();

        history.unshift({
            id: Date.now(),
            expression: calculation,
            result: answer,
            date: new Date().toLocaleString("en-IN"),
            type: type || (scientificMode ? "Scientific" : "Basic")
        });

        writeStorage(
            HISTORY_KEY,
            JSON.stringify(history.slice(0, 500))
        );
    }

    // ==========================================
    // SOUND
    // ==========================================

    function playSound() {

        if (!soundEnabled) return;

        try {

            const AudioContextClass =
                window.AudioContext || window.webkitAudioContext;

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

    // ==========================================
    // VIBRATION
    // ==========================================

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
    // BASIC CALCULATOR
    // ==========================================

    function clearCalculator() {

        expression = "";
        result = "0";
        justCalculated = false;

        updateDisplay();
    }

    function deleteLast() {

        if (justCalculated) {
            justCalculated = false;
        }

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

            if (!expression && value !== "-") {
                return;
            }

            if (operators.includes(last)) {
                expression = expression.slice(0, -1);
            }
        }

        if (value === ".") {

            const currentNumber =
                expression.split(/[+\-*/^()%]/).pop();

            if (currentNumber.includes(".")) {
                return;
            }

            if (!currentNumber) {
                expression += "0";
            }
        }

        if (value === "%") {

            if (!expression || /[+\-*/^%]$/.test(expression)) {
                return;
            }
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

        if (justCalculated) {
            justCalculated = false;
        }

        expression += "^2";
        result = expression;

        updateDisplay();
    }

    function toggleSign() {

        if (!expression) return;

        if (justCalculated) {
            expression = String(-Number(expression));
            result = formatNumber(Number(expression));
            justCalculated = false;
            updateDisplay();
            return;
        }

        expression = expression.startsWith("-")
            ? expression.substring(1)
            : "-" + expression;

        result = expression;

        updateDisplay();
    }

    function calculate() {

        if (!expression) return;

        try {

            const calculation = expression;
            const answer = calculateExpression(calculation);
            const formatted = formatNumber(answer);

            saveHistory(calculation, formatted);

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

    // ==========================================
    // BUTTON HANDLER
    // ==========================================

    function handleButton(button) {

        const value = button.dataset.value;
        const action = button.dataset.action;
        const functionName = button.dataset.function;

        buttonFeedback();

        if (value !== undefined) {
            addValue(value);
        }

        if (functionName) {
            addFunction(functionName);
        }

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

    if (buttons) {

        buttons.addEventListener("click", (event) => {

            const button = event.target.closest("button");

            if (button) {
                handleButton(button);
            }
        });
    }

    if (scientificButtons) {

        scientificButtons.addEventListener("click", (event) => {

            const button = event.target.closest("button");

            if (button) {
                handleButton(button);
            }
        });
    }

    // ==========================================
    // DEG / RAD
    // ==========================================

    function updateAngleMode() {

        if (!angleButton) return;

        angleButton.textContent = angleMode;
        angleButton.dataset.mode = angleMode;
    }

    if (angleButton) {

        angleButton.addEventListener("click", () => {

            buttonFeedback();

            angleMode = angleMode === "DEG" ? "RAD" : "DEG";

            writeStorage(ANGLE_KEY, angleMode);

            updateAngleMode();
        });
    }

    updateAngleMode();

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
        const absoluteMinutes = Math.abs(totalMinutes);

        const hours = Math.floor(absoluteMinutes / 60);
        const minutes = absoluteMinutes % 60;

        return (negative ? "-" : "") +
            padTime(hours) + ":" + padTime(minutes);
    }

    function getTimeDescription(totalMinutes) {

        const absoluteMinutes = Math.abs(totalMinutes);

        const hours = Math.floor(absoluteMinutes / 60);
        const minutes = absoluteMinutes % 60;

        const parts = [];

        if (hours > 0) {
            parts.push(hours + (hours === 1 ? " hour" : " hours"));
        }

        if (minutes > 0) {
            parts.push(minutes + (minutes === 1 ? " minute" : " minutes"));
        }

        if (parts.length === 0) {
            return "0 minutes";
        }

        return (totalMinutes < 0 ? "Minus " : "") + parts.join(" and ");
    }

    function getTimeRowsData() {

        if (!timeRows) {
            return {
                valid: false,
                message: "Time calculator unavailable."
            };
        }

        const rows = timeRows.querySelectorAll(".time-row");

        if (rows.length === 0) {
            return {
                valid: false,
                message: "Add at least one time entry."
            };
        }

        const values = [];

        for (let index = 0; index < rows.length; index++) {

            const row = rows[index];

            const hoursInput = row.querySelector(".time-hours");
            const minutesInput = row.querySelector(".time-minutes");

            if (!hoursInput || !minutesInput) continue;

            const hoursText = hoursInput.value.trim();
            const minutesText = minutesInput.value.trim();

            const hours = hoursText === "" ? 0 : Number(hoursText);
            const minutes = minutesText === "" ? 0 : Number(minutesText);

            if (!Number.isSafeInteger(hours) || hours < 0) {
                return {
                    valid: false,
                    message: "Entry " + (index + 1) + ": Enter valid hours."
                };
            }

            if (
                !Number.isInteger(minutes) ||
                minutes < 0 ||
                minutes > 59
            ) {
                return {
                    valid: false,
                    message: "Entry " + (index + 1) +
                        ": Minutes must be between 0 and 59."
                };
            }

            const total = hours * 60 + minutes;

            if (!Number.isSafeInteger(total)) {
                return {
                    valid: false,
                    message: "Entry " + (index + 1) + ": Time value is too large."
                };
            }

            values.push(total);
        }

        return {
            valid: true,
            values: values
        };
    }

    function updateTimeRowNumbers() {

        if (!timeRows) return;

        const rows = timeRows.querySelectorAll(".time-row");

        rows.forEach((row, index) => {

            const number = row.querySelector(".time-row-number");

            if (number) {
                number.textContent = index + 1;
            }

            const removeButton = row.querySelector(".remove-time-row");

            if (removeButton) {
                removeButton.disabled = rows.length <= 1;
                removeButton.title = rows.length <= 1
                    ? "At least one row is required"
                    : "Remove this row";
            }
        });
    }

    function updateTimeCalculation() {

        if (!timeRows || !timeResult || !timeOperation) {
            return;
        }

        const data = getTimeRowsData();

        if (!data.valid) {

            if (timeError) {
                timeError.textContent = data.message;
            }

            timeResult.textContent = "--:--";

            if (timeResultDetails) {
                timeResultDetails.textContent = "Please check your entries.";
            }

            lastTimeCalculation = null;
            return;
        }

        if (timeError) {
            timeError.textContent = "";
        }

        const values = data.values;
        const operation = timeOperation.value;

        let totalMinutes = 0;

        if (operation === "subtract") {

            totalMinutes = values[0] || 0;

            for (let index = 1; index < values.length; index++) {
                totalMinutes -= values[index];
            }

        } else {

            totalMinutes = values.reduce(
                (sum, value) => sum + value,
                0
            );
        }

        if (!Number.isSafeInteger(totalMinutes)) {

            if (timeError) {
                timeError.textContent = "The total time is too large.";
            }

            timeResult.textContent = "--:--";
            lastTimeCalculation = null;
            return;
        }

        const formatted = formatTime(totalMinutes);
        const description = getTimeDescription(totalMinutes);

        timeResult.textContent = formatted;

        if (timeResultDetails) {
            timeResultDetails.textContent = description;
        }

        const operator = operation === "subtract" ? " − " : " + ";

        const expressionText = values
            .map(formatTime)
            .join(operator);

        lastTimeCalculation = {
            expression: expressionText,
            result: formatted,
            totalMinutes: totalMinutes,
            type: "Time"
        };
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
        hoursInput.placeholder = "00";
        hoursInput.value = hours;

        hoursGroup.appendChild(hoursLabel);
        hoursGroup.appendChild(hoursInput);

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
        minutesInput.placeholder = "00";
        minutesInput.value = minutes;

        minutesGroup.appendChild(minutesLabel);
        minutesGroup.appendChild(minutesInput);

        const removeButton = document.createElement("button");
        removeButton.className = "remove-time-row";
        removeButton.type = "button";
        removeButton.setAttribute("aria-label", "Remove time");
        removeButton.textContent = "×";

        row.appendChild(number);
        row.appendChild(hoursGroup);
        row.appendChild(colon);
        row.appendChild(minutesGroup);
        row.appendChild(removeButton);

        return row;
    }

    // ADD TIME ROW

    if (addTimeRowButton && timeRows) {

        addTimeRowButton.addEventListener("click", () => {

            buttonFeedback();

            const count = timeRows.querySelectorAll(".time-row").length;

            if (count >= MAX_TIME_ROWS) {

                if (timeError) {
                    timeError.textContent =
                        "Maximum 100 time entries allowed.";
                }

                return;
            }

            const row = createTimeRow();

            timeRows.appendChild(row);

            updateTimeRowNumbers();
            updateTimeCalculation();

            row.querySelector(".time-hours").focus();
        });
    }

    // REMOVE TIME ROW

    if (timeRows) {

        timeRows.addEventListener("click", (event) => {

            const removeButton = event.target.closest(".remove-time-row");

            if (!removeButton) return;

            buttonFeedback();

            const rows = timeRows.querySelectorAll(".time-row");

            if (rows.length <= 1) {

                if (timeError) {
                    timeError.textContent =
                        "At least one time entry is required.";
                }

                return;
            }

            const row = removeButton.closest(".time-row");

            if (row) {
                row.remove();
            }

            updateTimeRowNumbers();
            updateTimeCalculation();
        });

        timeRows.addEventListener("input", (event) => {

            if (
                event.target.classList.contains("time-hours") ||
                event.target.classList.contains("time-minutes")
            ) {
                updateTimeCalculation();
            }
        });

        timeRows.addEventListener("change", updateTimeCalculation);
    }

    // OPERATION CHANGE

    if (timeOperation) {

        timeOperation.addEventListener("change", () => {
            buttonFeedback();
            updateTimeCalculation();
        });
    }

    // COPY RESULT

    async function copyText(text) {

        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return true;
        }

        const textarea = document.createElement("textarea");

        textarea.value = text;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";

        document.body.appendChild(textarea);
        textarea.select();

        const copied = document.execCommand("copy");

        textarea.remove();

        if (!copied) {
            throw new Error("Copy failed");
        }

        return true;
    }

    if (copyTimeResultButton) {

        copyTimeResultButton.addEventListener("click", async () => {

            buttonFeedback();
            updateTimeCalculation();

            if (!lastTimeCalculation) return;

            try {

                await copyText(lastTimeCalculation.result);

                saveHistory(
                    lastTimeCalculation.expression,
                    lastTimeCalculation.result,
                    "Time"
                );

                copyTimeResultButton.textContent = "Copied!";

                setTimeout(() => {
                    copyTimeResultButton.textContent = "Copy Result";
                }, 1500);

            } catch (error) {

                console.error("Copy error:", error);

                if (timeError) {
                    timeError.textContent =
                        "Unable to copy. Please try again.";
                }
            }
        });
    }

    // CLEAR TIME CALCULATOR

    if (clearTimeCalculatorButton && timeRows) {

        clearTimeCalculatorButton.addEventListener("click", () => {

            buttonFeedback();

            timeRows.innerHTML = "";
            timeRows.appendChild(createTimeRow());

            if (timeOperation) {
                timeOperation.value = "add";
            }

            updateTimeRowNumbers();
            updateTimeCalculation();

            if (timeError) {
                timeError.textContent = "";
            }
        });
    }

    // INITIAL TIME CALCULATION

    updateTimeRowNumbers();
    updateTimeCalculation();

    // ==========================================
    // KEYBOARD SUPPORT
    // ==========================================

    document.addEventListener("keydown", (event) => {

        const target = event.target;

        if (
            target &&
            (
                target.tagName === "INPUT" ||
                target.tagName === "TEXTAREA" ||
                target.tagName === "SELECT" ||
                target.isContentEditable
            )
        ) {
            return;
        }

        if (event.ctrlKey || event.altKey || event.metaKey) {
            return;
        }

        if (/^[0-9.]$/.test(event.key)) {

            addValue(event.key);

        } else if (
            ["+", "-", "*", "/", "%", "(", ")", "^"].includes(event.key)
        ) {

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
    // MOBILE MENU
    // ==========================================

    if (menuButton && sidebar) {

        menuButton.addEventListener("click", () => {
            sidebar.classList.toggle("open");
        });

        document.addEventListener("click", (event) => {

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
    // THEME
    // ==========================================

    function applyTheme(theme) {

        document.body.classList.toggle("dark", theme === "dark");

        if (themeButton) {
            themeButton.textContent =
                theme === "dark" ? "☀" : "◐";
        }
    }

    const savedTheme = readStorage(THEME_KEY, "dark");

    applyTheme(savedTheme);

    if (themeButton) {

        themeButton.addEventListener("click", () => {

            const newTheme =
                document.body.classList.contains("dark")
                    ? "light"
                    : "dark";

            writeStorage(THEME_KEY, newTheme);
            applyTheme(newTheme);
        });
    }

    // ==========================================
    // SETTINGS API
    // ==========================================

    window.MATHIX_SETTINGS = {

        getSound: () => soundEnabled,

        setSound: (enabled) => {

            soundEnabled = Boolean(enabled);

            writeStorage(SOUND_KEY, String(soundEnabled));
        },

        getVibration: () => vibrationEnabled,

        setVibration: (enabled) => {

            vibrationEnabled = Boolean(enabled);

            writeStorage(VIBRATION_KEY, String(vibrationEnabled));
        },

        getHistory: getHistory,

        clearHistory: () => {
            localStorage.removeItem(HISTORY_KEY);
        },

        getAngleMode: () => angleMode,

        setAngleMode: (mode) => {

            if (mode !== "DEG" && mode !== "RAD") {
                return;
            }

            angleMode = mode;

            writeStorage(ANGLE_KEY, angleMode);
            updateAngleMode();
        }
    };

    // ==========================================
    // NAVIGATION
    // ==========================================

    const navItems = document.querySelectorAll(".nav-item");

    navItems.forEach((item) => {

        item.addEventListener("click", () => {

            navItems.forEach((nav) => {
                nav.classList.remove("active");
            });

            item.classList.add("active");

            const page = item.dataset.page;

            if (pageTitle) {
                pageTitle.textContent = item.textContent.trim();
            }

            scientificMode = page === "scientific";

            if (calculatorPage) {
                calculatorPage.hidden =
                    page !== "basic" && page !== "home";
            }

            if (scientificPage) {
                scientificPage.hidden = page !== "scientific";
            }

            if (timePage) {
                timePage.hidden = page !== "time";
            }

            if (sidebar) {
                sidebar.classList.remove("open");
            }

            updateDisplay();
            updateTimeCalculation();
        });
    });

    // ==========================================
    // INITIAL DISPLAY
    // ==========================================

    updateDisplay();

    console.log("MATHIX Calculator initialized successfully.");

});
```
