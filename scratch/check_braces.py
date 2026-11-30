with open('src/screens/PresupuestoComparativoScreen.tsx') as f:
    text = f.read()

in_single = False
in_double = False
in_backtick = False
in_line_comment = False
in_block_comment = False

stack = []
i = 0
line = 1
col = 1
while i < len(text):
    c = text[i]
    if c == '\n':
        line += 1
        col = 1
        in_line_comment = False
        i += 1
        continue
    
    if in_line_comment:
        i += 1
        col += 1
        continue
    if in_block_comment:
        if c == '*' and i + 1 < len(text) and text[i+1] == '/':
            in_block_comment = False
            i += 2
            col += 2
            continue
        i += 1
        col += 1
        continue

    if not in_single and not in_double and not in_backtick:
        if c == '/' and i + 1 < len(text) and text[i+1] == '/':
            in_line_comment = True
            i += 2
            col += 2
            continue
        if c == '/' and i + 1 < len(text) and text[i+1] == '*':
            in_block_comment = True
            i += 2
            col += 2
            continue

    if c == "'" and not in_double and not in_backtick:
        if i > 0 and text[i-1] == '\\':
            pass
        else:
            in_single = not in_single
    elif c == '"' and not in_single and not in_backtick:
        if i > 0 and text[i-1] == '\\':
            pass
        else:
            in_double = not in_double
    elif c == '`' and not in_single and not in_double:
        if i > 0 and text[i-1] == '\\':
            pass
        else:
            in_backtick = not in_backtick

    if not in_single and not in_double and not in_backtick:
        if c == '{':
            stack.append((line, col))
        elif c == '}':
            if not stack:
                print(f"Unmatched }} at line {line}, col {col}")
            else:
                stack.pop()
    i += 1
    col += 1

print("Remaining open braces outside strings/comments:", len(stack))
if stack:
    for s in stack[:5]:
        print("Open brace at line", s[0], "col", s[1])
