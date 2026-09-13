import io, re

# ---------------------------------------------------------------------------
# Second instrumented build: render the exact card from login.tsx in isolation,
# so we can tell whether the Button itself is broken or its position matters.
# ---------------------------------------------------------------------------
p = r"c:\5 my-latest-portfolio-web\mobile\app\_layout.tsx"
s = io.open(p, encoding="utf-8").read()

if "LoginScreen" not in s:
    s = s.replace(
        'import { ThemeProvider, useTheme } from "../src/theme";',
        'import { ThemeProvider, useTheme } from "../src/theme";\n'
        'import LoginScreen from "./(auth)/login";',
    )
    s = s.replace(
        "      <Stack\n        screenOptions={{",
        "      <LoginScreen />\n      <Stack\n        screenOptions={{",
    )
    io.open(p, "w", encoding="utf-8").write(s)
    print("patched: login screen is now mounted at the layout root")
else:
    print("already patched")
