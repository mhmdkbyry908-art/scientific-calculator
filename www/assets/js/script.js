    const inp = document.querySelector('#inp');

    let justEvaluated = false;

    /*  Input  */

    function numbers(s) {
        append(s.innerText);
    }

    function append(value) {
        if (justEvaluated) {
            if (/^[0-9.(πa-z√]/i.test(value)) {
                inp.value = '';
            }

            justEvaluated = false;
        }

        const last = inp.value.slice(-1);

        if (
            (value === 'π' || /^[a-z√]/i.test(value)) &&
            /[0-9π)]/.test(last)
        ) {
            inp.value += '×';
        }

        inp.value += value;
    }

    function _op(op) {
        if (justEvaluated) {
            justEvaluated = false;
        }

        if (op === '%') {
            if (/[0-9π)]/.test(inp.value.slice(-1))) {
                inp.value += '%';
            }
            return;
        }

        if (!inp.value && op !== '−') return;

        const operators = ['+', '−', '×', '÷', '^'];
        const last = inp.value.slice(-1);

        if (operators.includes(last)) {
            inp.value = inp.value.slice(0, -1);
        }

        inp.value += op;
    }

    /*  Decimal  */

    function decimal() {
        if (justEvaluated) {
            inp.value = '';
            justEvaluated = false;
        }

        const value = inp.value;
        const last = value.slice(-1);

        if (last === ')' || last === 'π') {
            inp.value += '×0.';
            return;
        }

        const currentNumber = value.split(/[+−×÷%^()]/).pop();

        if (currentNumber.includes('.')) return;

        if (!currentNumber) {
            inp.value += '0.';
        } else {
            inp.value += '.';
        }
    }

    /*  Parentheses  */

    function parentheses(type) {
        if (justEvaluated) {
            if (type === '(') {
                inp.value = '';
            }
            justEvaluated = false;
        }

        const value = inp.value;

        if (type === '(') {
            const last = value.slice(-1);

            if (/[0-9π)]/.test(last)) {
                inp.value += '×';
            }

            inp.value += '(';
        }

        else {
            const open = (value.match(/\(/g) || []).length;
            const close = (value.match(/\)/g) || []).length;

            if (open > close && /[0-9π)]/.test(value.slice(-1))) {
                inp.value += ')';
            }
        }
    }

    /*  Scientific Functions  */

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
            append('^2');
            return;
        }

        append(functions[generator]);
    }

    /*  Clear & Backspace  */

    function clearInp() {
        inp.value = '';
        justEvaluated = false;
    }

    function backspace() {
        if (justEvaluated) {
            clearInp();
            return;
        }

        const functionMatch = inp.value.match(/(sin|cos|tan|log|ln|sqrt)\($/);

        if (functionMatch) {
            inp.value = inp.value.slice(0, -functionMatch[0].length);
        } else {
            inp.value = inp.value.slice(0, -1);
        }
    }

    /*  Tokenizer  */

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
            const number = expression.slice(i).match(/^(?:\d+\.?\d*|\.\d+)/);

            if (number) {
                tokens.push({
                    type: 'number',
                    value: Number(number[0])
                });

                i += number[0].length;
                continue;
            }

            // Mathematical functions
            const identifier = expression.slice(i).match(/^[a-z]+/i);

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

            // Operators and parentheses
            const symbols = {
                '−': '-',
                '×': '*',
                '÷': '/'
            };

            if ('+-−×÷*/%^()'.includes(char)) {
                tokens.push({
                    type: 'symbol',
                    value: symbols[char] || char
                });

                i++;
                continue;
            }

            throw new Error('Invalid character');
        }

        return tokens;
    }

    /*  Parser  */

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

        function parseExpression() {
            let result = parseTerm();

            while (peek()?.value === '+' || peek()?.value === '-') {
                const operator = consume().value;
                const right = parseTerm();

                result = operator === '+'
                    ? result + right
                    : result - right;
            }

            return result;
        }

        function parseTerm() {
            let result = parseUnary();

            while (peek()?.value === '*' || peek()?.value === '/') {
                const operator = consume().value;
                const right = parseUnary();

                if (operator === '/' && right === 0) {
                    throw new Error('Division by zero');
                }

                result = operator === '*'
                    ? result * right
                    : result / right;
            }

            return result;
        }

        function parseUnary() {
            if (match('+')) return parseUnary();

            if (match('-')) return -parseUnary();

            return parsePower();
        }

        function parsePower() {
            const base = parsePostfix();

            if (match('^')) {
                return Math.pow(base, parseUnary());
            }

            return base;
        }

        function parsePostfix() {
            let result = parsePrimary();

            while (match('%')) {
                result /= 100;
            }

            return result;
        }

        function parsePrimary() {
            const token = consume();

            if (!token) {
                throw new Error('Incomplete expression');
            }

            if (token.type === 'number') {
                return token.value;
            }

            if (token.value === '(') {
                const result = parseExpression();

                if (!match(')')) {
                    throw new Error('Missing closing parenthesis');
                }

                return result;
            }

            if (token.type === 'function') {
                if (!match('(')) {
                    throw new Error('Function requires parentheses');
                }

                const value = parseExpression();

                if (!match(')')) {
                    throw new Error('Missing closing parenthesis');
                }

                switch (token.value) {
                    case 'sin':
                        return Math.sin(value * Math.PI / 180);

                    case 'cos':
                        return Math.cos(value * Math.PI / 180);

                    case 'tan':
                        if (Math.abs(Math.cos(value * Math.PI / 180)) < 1e-12) {
                            throw new Error('Undefined tangent');
                        }
                        return Math.tan(value * Math.PI / 180);

                    case 'log':
                        if (value <= 0) throw new Error('Invalid logarithm');
                        return Math.log10(value);

                    case 'ln':
                        if (value <= 0) throw new Error('Invalid logarithm');
                        return Math.log(value);

                    case 'sqrt':
                        if (value < 0) throw new Error('Invalid square root');
                        return Math.sqrt(value);

                    default:
                        throw new Error('Unknown function');
                }
            }

            throw new Error('Invalid expression');
        }

        const result = parseExpression();

        if (position !== tokens.length) {
            throw new Error('Unexpected input');
        }

        if (!Number.isFinite(result)) {
            throw new Error('Math error');
        }

        return result;
    }

    /*  Result  */

    function sum() {
        if (!inp.value.trim()) return;

        try {
            const result = calculate(inp.value);

            inp.value = String(Number(result.toPrecision(12)));

            justEvaluated = true;
        }

        catch (error) {
            console.error(error);
            inp.value = error.message;
            justEvaluated = true;
        }
    }
