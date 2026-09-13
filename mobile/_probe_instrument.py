import re, io, sys

# --- 1. Instrument the app entry tree so we can SEE which layer receives the tap.
#     (temporary diagnostic; reverted at the end)
app = r"c:\5 my-latest-portfolio-web\mobile\app\_layout.tsx"
src = io.open(app, encoding="utf-8").read()

# a View with an onStartShouldSetResponder at the very top of the tree
src = src.replace(
    '<View\n      style={{ flex: 1, backgroundColor: colors.background }}\n      onLayout={onLayout}\n    >',
    '<View\n      style={{ flex: 1, backgroundColor: colors.background }}\n      onLayout={onLayout}\n      onStartShouldSetResponder={() => true}\n      onResponderRelease={() => { const L = require("react-native").LogBox; console.log("[PROBE] ROOT LAYOUT RECEIVED THE TAP"); }}\n    >',
)
io.open(app, "w", encoding="utf-8").write(src)
print("instrumented _layout.tsx:", "PROBE" in src)

# --- 2. Report the OTHER places that use ScrollView + flexGrow:1 + justifyContent:center
targets = [
    r"c:\5 my-latest-portfolio-web\mobile\app\(auth)\login.tsx",
]
for t in targets:
    s = io.open(t, encoding="utf-8").read()
    m = re.search(r"const styles = StyleSheet\.create\(\{(.*?)\n\}\);", s, re.S)
    print("----", t.split("\\")[-1], "----")
    print(m.group(1).strip()[:400] if m else "no styles")
