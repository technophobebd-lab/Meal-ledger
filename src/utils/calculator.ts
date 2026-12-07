/**
 * Safe pure-TypeScript arithmetic expression evaluator.
 * Supports +, -, *, /, decimals, and parentheses.
 * NO eval or Function constructor used.
 */
export function evaluateExpression(expr: string): number {
  try {
    const sanitized = expr.replace(/×/g, '*').replace(/÷/g, '/');
    const tokens = tokenize(sanitized);
    const rpn = toRPN(tokens);
    const result = evaluateRPN(rpn);
    if (isNaN(result) || !isFinite(result)) {
      throw new Error('Invalid calculation');
    }
    return Math.round(result * 100) / 100;
  } catch {
    return 0;
  }
}

function tokenize(str: string): string[] {
  const regex = /\d+(?:\.\d+)?|[+\-*/()]/g;
  return str.match(regex) || [];
}

function toRPN(tokens: string[]): string[] {
  const output: string[] = [];
  const operators: string[] = [];
  const precedence: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2 };

  for (const token of tokens) {
    if (!isNaN(Number(token))) {
      output.push(token);
    } else if ('+-*/'.includes(token)) {
      while (
        operators.length > 0 &&
        '+-*/'.includes(operators[operators.length - 1]) &&
        precedence[operators[operators.length - 1]] >= precedence[token]
      ) {
        output.push(operators.pop()!);
      }
      operators.push(token);
    } else if (token === '(') {
      operators.push(token);
    } else if (token === ')') {
      while (operators.length > 0 && operators[operators.length - 1] !== '(') {
        output.push(operators.pop()!);
      }
      operators.pop(); // pop '('
    }
  }

  while (operators.length > 0) {
    output.push(operators.pop()!);
  }

  return output;
}

function evaluateRPN(rpn: string[]): number {
  const stack: number[] = [];
  for (const token of rpn) {
    if (!isNaN(Number(token))) {
      stack.push(Number(token));
    } else {
      const b = stack.pop() || 0;
      const a = stack.pop() || 0;
      switch (token) {
        case '+':
          stack.push(a + b);
          break;
        case '-':
          stack.push(a - b);
          break;
        case '*':
          stack.push(a * b);
          break;
        case '/':
          if (b === 0) throw new Error('Division by zero');
          stack.push(a / b);
          break;
      }
    }
  }
  return stack[0] || 0;
}
