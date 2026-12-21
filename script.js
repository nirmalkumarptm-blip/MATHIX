
document.addEventListener("DOMContentLoaded", () => {

    // ELEMENTS
    const sidebar = document.getElementById("sidebar");
    const menuButton = document.getElementById("menuButton");
    const themeButton = document.getElementById("themeButton");

    const expressionDisplay = document.getElementById("expression");
    const resultDisplay = document.getElementById("result");
    const buttons = document.getElementById("calculatorButtons");

    const pageTitle = document.getElementById("pageTitle");
    const currentDate = document.getElementById("currentDate");

    // STORAGE
    const HISTORY_KEY = "mathix_calculation_history";
    const THEME_KEY = "mathix_theme";
    const SOUND_KEY = "mathix_sound";
    const VIBRATION_KEY = "mathix_vibration";

    // STATE
    let expression = "";
    let result = "0";
    let justCalculated = false;

    let soundEnabled =
        localStorage.getItem(SOUND_KEY) !== "false";

    let vibrationEnabled =
        localStorage.getItem(VIBRATION_KEY) !== "false";

    // DATE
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

    // INDIAN NUMBER FORMAT
    function formatNumber(number) {

        if (!Number.isFinite(number)) {
            return "Error";
        }

        return Number(number).toLocaleString("en-IN", {
            maximumFractionDigits: 10
        });
    }

    // SAFE CALCULATOR PARSER
    function calculateExpression(input) {

        const tokens = input.match(
            /(?:\d+\.?\d*|\.\d+)|[()+\-*/%]/g
        );

        if (
            !tokens ||
            tokens.join("") !== input.replace(/\s/g, "")
        ) {
            throw new Error("Invalid expression");
        }

        let position = 0;

        function parseExpression() {

            let value = parseTerm();

            while (
                tokens[position] === "+" ||
                tokens[position] === "-"
            ) {

                const operator = tokens[position++];
                const right = parseTerm();

                value = operator === "+"
                    ? value + right
                    : value - right;
            }

            return value;
        }

        function parseTerm() {

            let value = parseFactor();

            while (
                tokens[position] === "*" ||
                tokens[position] === "/"
            ) {

                const operator = tokens[position++];
                const right = parseFactor();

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

        function parseFactor() {

            let value;

            if (tokens[position] === "+") {
                position++;
                return parseFactor();
            }

            if (tokens[position] === "-") {
                position++;
                return -parseFactor();
            }

            if (tokens[position] === "(") {

                position++;

                value = parseExpression();

                if (tokens[position] !== ")") {
                    throw new Error("Missing bracket");
                }

                position++;

            } else {

                const token = tokens[position++];

                if (
                    token === undefined ||
                    !/^(?:\d+\.?\d*|\.\d+)$/.test(token)
                ) {
                    throw new Error("Invalid number");
                }

                value = Number(token);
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

    // DISPLAY
    function updateDisplay() {

        if (expressionDisplay) {
            expressionDisplay.textContent =
                expression || "0";
        }

        if (resultDisplay) {
            resultDisplay.textContent = result;
        }

        if (resultDisplay) {

            const length = resultDisplay.textContent.length;

            if (length > 12) {
                resultDisplay.style.fontSize = "clamp(30px, 9vw, 48px)";
            } else {
                resultDisplay.style.fontSize = "";
            }
        }
    }

    // HISTORY
    function getHistory() {

        try {

            return JSON.parse(
                localStorage.getItem(HISTORY_KEY)
            ) || [];

        } catch {

            return [];
        }
    }

    function saveHistory(calculation, answer) {

        const history = getHistory();

        history.unshift({
            id: Date.now(),
            expression: calculation,
            result: answer,
            date: new Date().toLocaleString("en-IN")
        });

        try {

            localStorage.setItem(
                HISTORY_KEY,
                JSON.stringify(history.slice(0, 500))
            );

        } catch (error) {

            console.error("History storage error:", error);
        }
    }

    // SOUND
    function playSound() {

        if (!soundEnabled) return;

        try {

            const AudioContextClass =
                window.AudioContext ||
                window.webkitAudioContext;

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
            // Audio is optional.
        }
    }

    // VIBRATION
    function vibrate() {

        if (
            vibrationEnabled &&
            navigator.vibrate
        ) {
            navigator.vibrate(15);
        }
    }

    function buttonFeedback() {
        playSound();
        vibrate();
    }

    // CLEAR
    function clearCalculator() {

        expression = "";
        result = "0";
        justCalculated = false;

        updateDisplay();
    }

    // DELETE
    function deleteLast() {

        if (justCalculated) {
            expression = String(expression);
            justCalculated = false;
        }

        expression = expression.slice(0, -1);

        result = expression || "0";

        updateDisplay();
    }

    // INPUT
    function addValue(value) {

        const operators = ["+", "-", "*", "/"];

        if (justCalculated) {

            if (
                !operators.includes(value) &&
                value !== "%"
            ) {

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
                expression.split(/[+\-*/()%]/).pop();

            if (currentNumber.includes(".")) {
                return;
            }

            if (!currentNumber) {
                expression += "0";
            }
        }

        if (value === "%") {

            if (!expression || /[+\-*/%]$/.test(expression)) {
                return;
            }
        }

        expression += value;

        result = expression;

        updateDisplay();
    }

    // SIGN
    function toggleSign() {

        if (!expression) return;

        if (expression.startsWith("-")) {
            expression = expression.substring(1);
        } else {
            expression = "-" + expression;
        }

        result = expression;
        justCalculated = false;

        updateDisplay();
    }

    // CALCULATE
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
            updateDisplay();

        }
    }

    // BUTTON EVENTS
    if (buttons) {

        buttons.addEventListener("click", (event) => {

            const button = event.target.closest("button");

            if (!button) return;

            buttonFeedback();

            const value = button.dataset.value;
            const action = button.dataset.action;

            if (value !== undefined) {
                addValue(value);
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
            }
        });
    }

    // KEYBOARD
    document.addEventListener("keydown", (event) => {

        if (
            event.ctrlKey ||
            event.altKey ||
            event.metaKey
        ) {
            return;
        }

        if (/^[0-9.]$/.test(event.key)) {

            addValue(event.key);

        } else if (
            ["+", "-", "*", "/", "%", "(", ")"].includes(event.key)
        ) {

            addValue(event.key);

        } else if (
            event.key === "Enter" ||
            event.key === "="
        ) {

            event.preventDefault();
            calculate();

        } else if (event.key === "Backspace") {

            deleteLast();

        } else if (event.key === "Escape") {

            clearCalculator();
        }
    });

    // MOBILE MENU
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

    // THEME
    function applyTheme(theme) {

        document.body.classList.toggle(
            "dark",
            theme === "dark"
        );

        if (themeButton) {
            themeButton.textContent =
                theme === "dark" ? "☀" : "◐";
        }
    }

    const savedTheme =
        localStorage.getItem(THEME_KEY) || "dark";

    applyTheme(savedTheme);

    if (themeButton) {

        themeButton.addEventListener("click", () => {

            const newTheme =
                document.body.classList.contains("dark")
                    ? "light"
                    : "dark";

            localStorage.setItem(THEME_KEY, newTheme);

            applyTheme(newTheme);
        });
    }

    // SETTINGS API FOR FUTURE SETTINGS PAGE
    window.MATHIX_SETTINGS = {

        getSound: () => soundEnabled,

        setSound: (enabled) => {

            soundEnabled = Boolean(enabled);

            localStorage.setItem(
                SOUND_KEY,
                String(soundEnabled)
            );
        },

        getVibration: () => vibrationEnabled,

        setVibration: (enabled) => {

            vibrationEnabled = Boolean(enabled);

            localStorage.setItem(
                VIBRATION_KEY,
                String(vibrationEnabled)
            );
        },

        getHistory: getHistory,

        clearHistory: () => {
            localStorage.removeItem(HISTORY_KEY);
        }
    };

    // NAVIGATION
    const navItems =
        document.querySelectorAll(".nav-item");

    navItems.forEach((item) => {

        item.addEventListener("click", () => {

            navItems.forEach((nav) => {
                nav.classList.remove("active");
            });

            item.classList.add("active");

            const page = item.dataset.page;

            if (pageTitle) {
                pageTitle.textContent =
                    item.textContent.trim();
            }

            if (sidebar) {
                sidebar.classList.remove("open");
            }
        });
    });

    // INITIAL DISPLAY
    updateDisplay();

});
