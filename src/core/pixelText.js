// =============================================================================
// PixelText — police pixel art 5 × 7 dessinée carré par carré, pour les logos
// (« SPACE STORM », « SERPENT ARRIVAL ») et les scores, dans le style des packs
// d'Ansimuz : dégradé vertical, contour sombre, ombre portée violette.
// Outil de dessin d'interface (pas un élément animé) : il n'hérite pas de Vehicle.
// =============================================================================
class PixelText {
  static GLYPHS = {
    A: [" ### ", "#   #", "#   #", "#####", "#   #", "#   #", "#   #"],
    C: [" ####", "#    ", "#    ", "#    ", "#    ", "#    ", " ####"],
    E: ["#####", "#    ", "#    ", "#### ", "#    ", "#    ", "#####"],
    I: ["#####", "  #  ", "  #  ", "  #  ", "  #  ", "  #  ", "#####"],
    L: ["#    ", "#    ", "#    ", "#    ", "#    ", "#    ", "#####"],
    M: ["#   #", "## ##", "# # #", "# # #", "#   #", "#   #", "#   #"],
    N: ["#   #", "##  #", "# # #", "#  ##", "#   #", "#   #", "#   #"],
    O: [" ### ", "#   #", "#   #", "#   #", "#   #", "#   #", " ### "],
    P: ["#### ", "#   #", "#   #", "#### ", "#    ", "#    ", "#    "],
    R: ["#### ", "#   #", "#   #", "#### ", "# #  ", "#  # ", "#   #"],
    S: [" ####", "#    ", "#    ", " ### ", "    #", "    #", "#### "],
    T: ["#####", "  #  ", "  #  ", "  #  ", "  #  ", "  #  ", "  #  "],
    V: ["#   #", "#   #", "#   #", "#   #", "#   #", " # # ", "  #  "],
    B: ["#### ", "#   #", "#   #", "#### ", "#   #", "#   #", "#### "],
    D: ["#### ", "#   #", "#   #", "#   #", "#   #", "#   #", "#### "],
    F: ["#####", "#    ", "#    ", "#### ", "#    ", "#    ", "#    "],
    G: [" ####", "#    ", "#    ", "#  ##", "#   #", "#   #", " ####"],
    H: ["#   #", "#   #", "#   #", "#####", "#   #", "#   #", "#   #"],
    J: ["  ###", "   # ", "   # ", "   # ", "   # ", "#  # ", " ##  "],
    K: ["#   #", "#  # ", "# #  ", "##   ", "# #  ", "#  # ", "#   #"],
    Q: [" ### ", "#   #", "#   #", "#   #", "# # #", "#  # ", " ## #"],
    U: ["#   #", "#   #", "#   #", "#   #", "#   #", "#   #", " ### "],
    W: ["#   #", "#   #", "#   #", "# # #", "# # #", "## ##", "#   #"],
    X: ["#   #", "#   #", " # # ", "  #  ", " # # ", "#   #", "#   #"],
    Y: ["#   #", "#   #", " # # ", "  #  ", "  #  ", "  #  ", "  #  "],
    Z: ["#####", "    #", "   # ", "  #  ", " #   ", "#    ", "#####"],
    "/": ["    #", "    #", "   # ", "  #  ", " #   ", "#    ", "#    "],
    0: [" ### ", "#   #", "#  ##", "# # #", "##  #", "#   #", " ### "],
    1: ["  #  ", " ##  ", "  #  ", "  #  ", "  #  ", "  #  ", " ### "],
    2: [" ### ", "#   #", "    #", "   # ", "  #  ", " #   ", "#####"],
    3: ["#####", "   # ", "  #  ", "   # ", "    #", "#   #", " ### "],
    4: ["   # ", "  ## ", " # # ", "#  # ", "#####", "   # ", "   # "],
    5: ["#####", "#    ", "#### ", "    #", "    #", "#   #", " ### "],
    6: ["  ## ", " #   ", "#    ", "#### ", "#   #", "#   #", " ### "],
    7: ["#####", "    #", "   # ", "  #  ", " #   ", " #   ", " #   "],
    8: [" ### ", "#   #", "#   #", " ### ", "#   #", "#   #", " ### "],
    9: [" ### ", "#   #", "#   #", " ####", "    #", "   # ", " ##  "],
  };

  // Largeur en pixels écran d'un texte (px = taille d'un « pixel » de la police)
  static width(str, px) {
    let w = 0;
    for (const ch of String(str)) w += (ch === " " ? 3 : 6) * px;
    return Math.max(0, w - px);
  }

  // opts : align ("left" | "center" | "right"), top / bottom (couleurs du dégradé),
  //        outline, shadow, wave (ondulation des lettres, en pixels)
  static draw(str, x, y, px, opts = {}) {
    const top = opts.top || [255, 255, 255];
    const bottom = opts.bottom || top;
    const outline = opts.outline || [20, 10, 32];
    const shadow = opts.shadow === undefined ? [80, 30, 110] : opts.shadow;
    const wave = opts.wave || 0;
    const w = PixelText.width(str, px);
    let x0 = x;
    if (opts.align === "center") x0 = x - w / 2;
    else if (opts.align === "right") x0 = x - w;

    // 3 passes : ombre portée, contour, lettres en dégradé
    const passes = [];
    if (shadow) passes.push({ dx: px, dy: px, grow: px * 0.5, col: () => shadow });
    passes.push({ dx: 0, dy: 0, grow: px * 0.5, col: () => outline });
    passes.push({ dx: 0, dy: 0, grow: 0, col: (r) => PixelText.mix(top, bottom, r / 6) });

    push();
    noStroke();
    for (const pass of passes) {
      let cx = x0;
      let i = 0;
      for (const ch of String(str)) {
        const glyph = PixelText.GLYPHS[ch.toUpperCase()];
        const oy = wave ? Math.sin(frameCount * 0.08 + i * 0.6) * wave : 0;
        if (glyph) {
          for (let r = 0; r < 7; r++) {
            fill(...pass.col(r));
            for (let c = 0; c < 5; c++) {
              if (glyph[r][c] !== "#") continue;
              rect(cx + c * px + pass.dx - pass.grow, y + oy + r * px + pass.dy - pass.grow, px + pass.grow * 2, px + pass.grow * 2);
            }
          }
        }
        cx += (ch === " " ? 3 : 6) * px;
        i++;
      }
    }
    pop();
  }

  static mix(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
}
