const inp = document.querySelector('#inp');
const preview = document.querySelector('#preview');

const buttons =
    document.querySelector('#calculatorButtons') ||
    document.querySelector('.buttons');

const clearHistoryButton =
    document.querySelector('#clearHistory');

let justEvaluated = false;
let hasError = false;


/* =========================
   Local Storage
========================= */

function readStorage(key, fallback) {
    try {
        const value = localStorage.getItem(key);

        return value === null
            ? fallback
            : JSON.parse(value);
    } catch {
        return fallback;
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(
            key,
            JSON.stringify(value)
        );
    } catch { }
}

let history = readStorage(
    'calculatorHistory',
    []
);

if (!Array.isArray(history)) {
    history = [];
}


/* =========================
   Input State
========================= */

function prepareInput(startFresh = false) {

    if (
        hasError ||
        (justEvaluated && startFresh)
    ) {
        inp.value = '';
    }

    hasError = false;
    justEvaluated = false;
}


/* =========================
   Keyboard Control
========================= */

inp.addEventListener(
    'keydown',
    function (event) {

        if (event.key === 'Enter') {
            event.preventDefault();
            sum();
            return;
        }

        if (event.key === 'Escape') {
            event.preventDefault();
            clearInp();
            return;
        }

        if (
            event.ctrlKey ||
            event.metaKey
        ) {
            return;
        }

        const allowedKeys = [
            'Backspace',
            'Delete',
            'ArrowLeft',
            'ArrowRight',
            'Home',
            'End',
            'Tab'
        ];

        if (
            allowedKeys.includes(event.key)
        ) {

            if (
                hasError &&
                (
                    event.key === 'Backspace' ||
                    event.key === 'Delete'
                )
            ) {
                event.preventDefault();
                clearInp();
            }

            return;
        }

        // Allow numbers only
        if (/^[0-9]$/.test(event.key)) {

            if (
                hasError ||
                justEvaluated
            ) {

                event.preventDefault();

                prepareInput(true);

                inp.value = event.key;

                updatePreview();
            }

            return;
        }

        event.preventDefault();
    }
);


/* =========================
   Numeric Paste Only
========================= */

inp.addEventListener(
    'paste',
    function (event) {

        const text =
            event.clipboardData.getData(
                'text'
            );

        if (!/^\d+$/.test(text)) {
            event.preventDefault();
            return;
        }

        if (
            hasError ||
            justEvaluated
        ) {
            prepareInput(true);
        }
    }
);


inp.addEventListener(
    'input',
    function () {

        hasError = false;

        justEvaluated = false;

        updatePreview();
    }
);


/* =========================
   Numbers
========================= */

function numbers(s) {

    append(s.innerText);
}


function append(value) {

    prepareInput(
        /^[0-9.(πa-z√]/i.test(value)
    );

    const last = inp.value.slice(-1);

    // Implicit multiplication

    if (
        (
            value === 'π' ||
            /^[a-z√]/i.test(value)
        ) &&
        /[0-9π)%]/.test(last)
    ) {

        inp.value += '×';
    }

    inp.value += value;
}


/* =========================
   Operators
========================= */

function _op(op) {

    prepareInput(false);

    // Percentage

    if (op === '%') {

        if (
            /[0-9π)]/.test(
                inp.value.slice(-1)
            )
        ) {
            inp.value += '%';
        }

        return;
    }

    if (
        !inp.value &&
        op !== '−'
    ) {
        return;
    }

    const operators = [
        '+',
        '−',
        '×',
        '÷',
        '^'
    ];

    const last = inp.value.slice(-1);

    if (operators.includes(last)) {

        if (
            op === '−' &&
            last !== '−'
        ) {

            inp.value += op;

            return;
        }

        inp.value =
            inp.value.slice(0, -1);
    }

    inp.value += op;
}


/* =========================
   Decimal
========================= */

function decimal() {

    prepareInput(true);

    const value = inp.value;

    const last = value.slice(-1);

    if (/[)π%]/.test(last)) {

        inp.value += '×0.';

        return;
    }

    const currentNumber =
        value.split(
            /[+−×÷%^()]/
        ).pop();

    if (
        currentNumber.includes('.')
    ) {
        return;
    }

    inp.value += currentNumber
        ? '.'
        : '0.';
}


/* =========================
   Parentheses
========================= */

function parentheses(type) {

    prepareInput(type === '(');

    const value = inp.value;

    if (type === '(') {

        if (
            /[0-9π)%]/.test(
                value.slice(-1)
            )
        ) {

            inp.value += '×';
        }

        inp.value += '(';

    } else {

        const open =
            (
                value.match(/\(/g) ||
                []
            ).length;

        const close =
            (
                value.match(/\)/g) ||
                []
            ).length;

        if (
            open > close &&
            /[0-9π)%]/.test(
                value.slice(-1)
            )
        ) {

            inp.value += ')';
        }
    }
}


/* =========================
   Scientific Functions
========================= */

function scientific(generator) {

    const functions = {

        sin: 'sin(',

        cos: 'cos(',

        tan: 'tan(',

        log: 'log(',

        ln: 'ln(',

        '√': '√('
    };

    if (generator === 'π') {

        append('π');

        return;
    }

    if (generator === 'x²') {

        if (hasError) {

            clearInp();

            return;
        }

        prepareInput(false);

        if (
            /[0-9π)%]/.test(
                inp.value.slice(-1)
            )
        ) {

            inp.value += '^2';
        }

        return;
    }

    if (functions[generator]) {

        append(
            functions[generator]
        );
    }
}


/* =========================
   Clear
========================= */

function clearInp() {

    inp.value = '';

    justEvaluated = false;

    hasError = false;

    preview.textContent = '';
}


/* =========================
   Backspace
========================= */

function backspace() {

    if (
        justEvaluated ||
        hasError
    ) {

        clearInp();

        return;
    }

    const functionMatch =
        inp.value.match(
            /(sin|cos|tan|log|ln|sqrt|√)\($/
        );

    if (functionMatch) {

        inp.value =
            inp.value.slice(
                0,
                -functionMatch[0].length
            );

    } else {

        inp.value =
            inp.value.slice(0, -1);
    }
}
/* =========================
   Tokenizer
========================= */

function tokenize(expression) {

    const tokens = [];

    let i = 0;

    while (i < expression.length) {

        const char = expression[i];

        // Ignore spaces

        if (/\s/.test(char)) {

            i++;

            continue;
        }

        // Square root

        if (char === '√') {

            tokens.push({

                type: 'function',

                value: 'sqrt'
            });

            i++;

            continue;
        }

        // Numbers

        const number =
            expression.slice(i).match(
                /^(?:\d+\.?\d*|\.\d+)/
            );

        if (number) {

            tokens.push({

                type: 'number',

                value: Number(number[0])
            });

            i += number[0].length;

            continue;
        }

        // Mathematical functions

        const identifier =
            expression.slice(i).match(
                /^[a-z]+/i
            );

        if (identifier) {

            tokens.push({

                type: 'function',

                value: identifier[0]
            });

            i += identifier[0].length;

            continue;
        }

        // Pi

        if (char === 'π') {

            tokens.push({

                type: 'number',

                value: Math.PI
            });

            i++;

            continue;
        }

        // Operators

        const symbols = {

            '−': '-',

            '×': '*',

            '÷': '/'
        };

        if (
            '+-−×÷*/%^()'.includes(char)
        ) {

            tokens.push({

                type: 'symbol',

                value: symbols[char] || char
            });

            i++;

            continue;
        }

        throw new Error(
            'Invalid character'
        );
    }

    return tokens;
}


/* =========================
   Parser
========================= */

function calculate(expression) {

    const tokens = tokenize(expression);

    let position = 0;


    function peek() {

        return tokens[position];
    }


    function consume() {

        return tokens[position++];
    }


    function match(value) {

        if (peek()?.value === value) {

            consume();

            return true;
        }

        return false;
    }


    /* Addition & Subtraction */

    function parseExpression() {

        let result = parseTerm();

        while (
            peek()?.value === '+' ||
            peek()?.value === '-'
        ) {

            const operator =
                consume().value;

            const right = parseTerm();

            result = operator === '+'
                ? result + right
                : result - right;
        }

        return result;
    }


    /* Multiplication & Division */

    function parseTerm() {

        let result = parseUnary();

        while (peek()) {

            const token = peek();

            // Explicit multiplication
            // and division

            if (
                token.value === '*' ||
                token.value === '/'
            ) {

                const operator =
                    consume().value;

                const right = parseUnary();

                if (
                    operator === '/' &&
                    right === 0
                ) {

                    throw new Error(
                        'Division by zero'
                    );
                }

                result = operator === '*'
                    ? result * right
                    : result / right;

                continue;
            }

            // Implicit multiplication
            //
            // Example:
            // 5(10)
            // 1215%6562
            // 2π
            // 5sin(30)

            if (
                token.type === 'number' ||
                token.type === 'function' ||
                token.value === '('
            ) {

                result *= parseUnary();

                continue;
            }

            break;
        }

        return result;
    }


    /* Positive & Negative */

    function parseUnary() {

        if (match('+')) {

            return parseUnary();
        }

        if (match('-')) {

            return -parseUnary();
        }

        return parsePower();
    }


    /* Powers */

    function parsePower() {

        const base = parsePostfix();

        if (match('^')) {

            return Math.pow(

                base,

                parseUnary()
            );
        }

        return base;
    }


    /* Percentage */

    function parsePostfix() {

        let result = parsePrimary();

        while (match('%')) {

            result /= 100;
        }

        return result;
    }


    /* Numbers, Functions & Parentheses */

    function parsePrimary() {

        const token = consume();

        if (!token) {

            throw new Error(
                'Incomplete expression'
            );
        }

        if (token.type === 'number') {

            return token.value;
        }

        if (token.value === '(') {

            const result =
                parseExpression();

            if (!match(')')) {

                throw new Error(
                    'Missing closing parenthesis'
                );
            }

            return result;
        }


        /* Scientific Functions */

        if (token.type === 'function') {

            if (!match('(')) {

                throw new Error(
                    'Function requires parentheses'
                );
            }

            const value =
                parseExpression();

            if (!match(')')) {

                throw new Error(
                    'Missing closing parenthesis'
                );
            }

            switch (token.value) {


                /* Sine */

                case 'sin':

                    return Math.sin(

                        value * Math.PI / 180
                    );


                /* Cosine */

                case 'cos':

                    return Math.cos(

                        value * Math.PI / 180
                    );


                /* Tangent */

                case 'tan':

                    if (
                        Math.abs(
                            Math.cos(
                                value * Math.PI / 180
                            )
                        ) < 1e-12
                    ) {

                        throw new Error(
                            'Undefined tangent'
                        );
                    }

                    return Math.tan(

                        value * Math.PI / 180
                    );


                /* Logarithm */

                case 'log':

                    if (value <= 0) {

                        throw new Error(
                            'Invalid logarithm'
                        );
                    }

                    return Math.log10(value);


                /* Natural Logarithm */

                case 'ln':

                    if (value <= 0) {

                        throw new Error(
                            'Invalid logarithm'
                        );
                    }

                    return Math.log(value);


                /* Square Root */

                case 'sqrt':

                    if (value < 0) {

                        throw new Error(
                            'Invalid square root'
                        );
                    }

                    return Math.sqrt(value);


                default:

                    throw new Error(
                        'Unknown function'
                    );
            }
        }

        throw new Error(
            'Invalid expression'
        );
    }


    /* Final Result */

    const result = parseExpression();

    if (position !== tokens.length) {

        throw new Error(
            'Unexpected input'
        );
    }

    if (!Number.isFinite(result)) {

        throw new Error(
            'Math error'
        );
    }

    return result;
}
/* =========================
   Save History
========================= */

function saveHistory(expression, result) {

    history.unshift({

        expression,

        result
    });

    writeStorage(

        'calculatorHistory',

        history
    );

    renderHistory();
}


/* =========================
   Delete History
========================= */

function deleteHistory(index) {

    history.splice(index, 1);

    writeStorage(

        'calculatorHistory',

        history
    );

    renderHistory();
}


/* =========================
   Clear All History
========================= */

function clearAllHistory() {

    history = [];

    try {

        localStorage.removeItem(
            'calculatorHistory'
        );

    } catch { }

    renderHistory();
}


/* =========================
   Render History
========================= */

function renderHistory() {

    const historyList =
        document.querySelector(
            '#historyList'
        );

    if (!historyList) return;

    historyList.replaceChildren();

    // Empty History

    if (!history.length) {

        const empty =
            document.createElement('p');

        empty.className =
            'empty-history';

        empty.textContent =
            'No calculations yet';

        historyList.appendChild(empty);

        return;
    }


    history.forEach(

        (item, index) => {

            const row =
                document.createElement(
                    'div'
                );

            row.className =
                'history-item';


            const content =
                document.createElement(
                    'div'
                );

            content.className =
                'history-content';


            const expression =
                document.createElement(
                    'span'
                );

            expression.className =
                'history-expression';

            expression.textContent =
                item.expression;


            const result =
                document.createElement(
                    'span'
                );

            result.className =
                'history-result';

            result.textContent =
                '= ' + item.result;


            content.append(

                expression,

                result
            );


            // Delete Button

            const remove =
                document.createElement(
                    'button'
                );

            remove.className =
                'delete-history';

            remove.type = 'button';

            remove.setAttribute(

                'aria-label',

                'Delete calculation'
            );


            const icon =
                document.createElement(
                    'i'
                );

            icon.className =
                'fa-solid fa-trash';

            remove.appendChild(icon);


            row.append(

                content,

                remove
            );


            // Restore Result

            row.addEventListener(

                'click',

                () => {

                    inp.value =
                        String(item.result);

                    justEvaluated = true;

                    hasError = false;

                    preview.textContent = '';

                    closePanels();
                }
            );


            // Delete Single Item

            remove.addEventListener(

                'click',

                event => {

                    event.stopPropagation();

                    deleteHistory(index);
                }
            );


            historyList.appendChild(row);
        }
    );
}


/* =========================
   Format Result
========================= */

function formatResult(result) {

    return String(

        Number(

            result.toPrecision(12)
        )
    );
}


/* =========================
   Equal / Calculate
========================= */

function sum() {

    // Prevent repeated equal
    // and empty calculation

    if (
        justEvaluated ||
        hasError ||
        !inp.value.trim()
    ) {

        return;
    }

    const expression = inp.value;

    preview.textContent = '';

    let result;

    try {

        result = calculate(expression);

    } catch (error) {

        inp.value = error.message;

        hasError = true;

        justEvaluated = false;

        return;
    }

    const formatted =
        formatResult(result);

    inp.value = formatted;

    justEvaluated = true;

    hasError = false;

    saveHistory(

        expression,

        formatted
    );
}


/* =========================
   Live Preview
========================= */

function updatePreview() {

    const expression =
        inp.value.trim();

    preview.textContent = '';

    if (
        !expression ||
        justEvaluated ||
        hasError
    ) {

        return;
    }

    try {

        const formatted =
            formatResult(

                calculate(expression)
            );

        if (formatted !== expression) {

            preview.textContent =
                '= ' + formatted;
        }

    } catch {

        preview.textContent = '';
    }
}


/* =========================
   Calculator Button Events
========================= */

buttons.addEventListener(

    'click',

    event => {

        if (
            event.target.closest('button')
        ) {

            updatePreview();
        }
    }
);


clearHistoryButton?.addEventListener(

    'click',

    clearAllHistory
);


renderHistory();


/* =========================
   Interface Controls
========================= */

const modeToggle =
    document.querySelector(
        '#modeToggle'
    );

const modeText =
    document.querySelector(
        '#modeText'
    );

const historyToggle =
    document.querySelector(
        '#historyToggle'
    );

const themeToggle =
    document.querySelector(
        '#themeToggle'
    );

const historyPanel =
    document.querySelector(
        '#historyPanel'
    );

const themePanel =
    document.querySelector(
        '#themePanel'
    );

const overlay =
    document.querySelector(
        '#panelOverlay'
    ) ||
    document.querySelector(
        '.panel-overlay'
    );


/* =========================
   Standard / Scientific Mode
========================= */

function setScientific(enabled) {

    buttons.classList.toggle(

        'scientific-open',

        enabled
    );

    modeToggle?.setAttribute(

        'aria-expanded',

        String(enabled)
    );

    if (modeText) {

        modeText.textContent =
            enabled
                ? 'Scientific'
                : 'Standard';
    }
}


// Default Standard Mode

setScientific(false);


modeToggle?.addEventListener(

    'click',

    () => {

        setScientific(

            !buttons.classList.contains(
                'scientific-open'
            )
        );
    }
);


/* =========================
   Close Panels
========================= */

function closePanels() {

    [
        historyPanel,
        themePanel
    ].forEach(

        panel => {

            if (panel) {

                panel.hidden = true;
            }
        }
    );


    [
        historyToggle,
        themeToggle
    ].forEach(

        toggle => {

            toggle?.setAttribute(

                'aria-expanded',

                'false'
            );
        }
    );


    if (overlay) {

        overlay.hidden = true;
    }
}


/* =========================
   Open Panels
========================= */

function openPanel(panel, toggle) {

    if (!panel) return;

    const wasOpen = !panel.hidden;

    closePanels();

    if (!wasOpen) {

        panel.hidden = false;

        toggle?.setAttribute(

            'aria-expanded',

            'true'
        );

        if (overlay) {

            overlay.hidden = false;
        }
    }
}


/* History Toggle */

historyToggle?.addEventListener(

    'click',

    () => {

        openPanel(

            historyPanel,

            historyToggle
        );
    }
);


/* Theme Toggle */

themeToggle?.addEventListener(

    'click',

    () => {

        openPanel(

            themePanel,

            themeToggle
        );
    }
);


/* Overlay Click */

overlay?.addEventListener(

    'click',

    closePanels
);


/* Panel Close Buttons */

[
    historyPanel,
    themePanel
].forEach(

    panel => {

        panel?.querySelectorAll(

            '[data-close-panel], ' +
            '.panel-close, ' +
            '.close-panel, ' +
            '#closeHistory, ' +
            '#closeTheme'

        ).forEach(

            button => {

                button.addEventListener(

                    'click',

                    closePanels
                );
            }
        );
    }
);


/* Escape To Close */

document.addEventListener(

    'keydown',

    event => {

        if (

            event.key === 'Escape' &&

            (

                (
                    historyPanel &&
                    !historyPanel.hidden
                ) ||

                (
                    themePanel &&
                    !themePanel.hidden
                )
            )
        ) {

            event.preventDefault();

            closePanels();
        }
    }
);


/* =========================
   Theme System
========================= */

const themes = [

    'midnight',

    'emerald',

    'graphite',

    'mocha',

    'violet',

    'ocean',

    'rose',

    'light',

    'sandstone',

    'forest'
];


function setTheme(theme) {

    if (!themes.includes(theme)) {

        return;
    }

    // Apply Theme

    document.body.dataset.theme =
        theme;


    // Save Theme

    writeStorage(

        'calculatorTheme',

        theme
    );


    // Active Theme Card

    document.querySelectorAll(

        '[data-theme-choice]'

    ).forEach(

        card => {

            const active =

                card.dataset.themeChoice
                === theme;

            card.classList.toggle(

                'active',

                active
            );

            card.setAttribute(

                'aria-pressed',

                String(active)
            );
        }
    );
}


/* Restore Saved Theme */

const storedTheme = readStorage(

    'calculatorTheme',

    'midnight'
);

setTheme(storedTheme);


/* Theme Card Events */

document.querySelectorAll(

    '[data-theme-choice]'

).forEach(

    card => {

        card.addEventListener(

            'click',

            () => {

                setTheme(

                    card.dataset.themeChoice
                );
            }
        );
    }
);


/* =========================
   Mobile Touch Optimization
========================= */

buttons.querySelectorAll(

    'button'

).forEach(

    button => {


        // Disable Context Menu

        button.addEventListener(

            'contextmenu',

            event => {

                event.preventDefault();
            }
        );


        // Disable Text Selection

        button.addEventListener(

            'selectstart',

            event => {

                event.preventDefault();
            }
        );


        // Disable Drag

        button.addEventListener(

            'dragstart',

            event => {

                event.preventDefault();
            }
        );
    }
);


/* =========================
   Scientific Calculator
   POWERED BY MOHAMMAD KABIRI
========================= */