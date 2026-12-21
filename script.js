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

    // STATE
    let expression = "";
    let result = "0";
    let justCalculated = false;

    const HISTORY_KEY = "mathix_calculation_history";
    const THEME_KEY = "mathix_theme";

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
        if (!Number.isFinite(number)) return "Error";

        return Number(number).toLocaleString("en-IN", {
            maximumFractionDigits: 10
        });
    }

    // SAFE MATHEMATICAL EXPRESSION PARSER
    function calculateExpression(input) {

        const tokens = input.match(
            /(?:\d+\.?\d*|\.\d+)|[()+\-*/%]/g
        );

        if (!tokens || tokens.join("") !== input.replace(/\s/g, "")) {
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
            resultDisplay.textContent =
                result;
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

        localStorage.setItem(
            HISTORY_KEY,
            JSON.stringify(history.slice(0, 500))
        );
    }

    // BUTTON SOUND
    function playSound() {
        try {
            const audio = new AudioContext();

            const oscillator = audio.createOscillator();
            const gain = audio.createGain();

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

    // VIBRATION
    function vibrate() {
        if (navigator.vibrate) {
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
        expression = expression.slice(0, -1);
        result = expression || "0";
        justCalculated = false;
        updateDisplay();
    }

    // INPUT
    function addValue(value) {

        const operators = ["+", "-", "*", "/"];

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

            const currentNumber = expression.split(/[+\-*/()%]/).pop();

            if (currentNumber.includes(".")) return;

            if (!currentNumber) {
                expression += "0";
            }
        }

        expression += value;

        result = expression;
        updateDisplay();
    }

    // SIGN CHANGE
    function toggleSign() {

        if (!expression) return;

        if (expression.startsWith("-")) {
            expression = expression.substring(1);
        } else {
            expression = "-" + expression;
        }

        result = expression;
        updateDisplay();
    }

    // CALCULATE
    function calculate() {

        if (!expression) return;

        try {

            const answer = calculateExpression(expression);

            const formatted = formatNumber(answer);

            saveHistory(expression, formatted);

            result = formatted;
            expression = String(answer);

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

    // KEYBOARD SUPPORT
    document.addEventListener("keydown", (event) => {

        if (event.ctrlKey || event.altKey || event.metaKey) {
            return;
        }

        if (/^[0-9.]$/.test(event.key)) {
            addValue(event.key);
        }

        else if (["+", "-", "*", "/", "%", "(", ")"].includes(event.key)) {
            addValue(event.key);
        }

        else if (event.key === "Enter" || event.key === "=") {
            event.preventDefault();
            calculate();
        }

        else if (event.key === "Backspace") {
            deleteLast();
        }

        else if (event.key === "Escape") {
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
        localStorage.getItem(THEME_KEY) || "light";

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

    // NAVIGATION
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

            if (sidebar) {
                sidebar.classList.remove("open");
            }

            // Other calculator pages will be connected
            // in the upcoming development stages.

        });

    });

    // INITIAL DISPLAY
    updateDisplay();

});
