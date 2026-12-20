/**
 * Generates a festive shareable invite card PNG (candlelit backdrop +
 * Kriskart Secret Santa wooden signboard + gold-trimmed group name pill)
 * using HTML5 Canvas — zero backend needed.
 */
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function buildInviteCardFile(groupName) {
  const W = 900;
  const H = 640;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  try {
    const [bg, board] = await Promise.all([
      loadImage("/assets/santa-room-bg.jpg"),
      loadImage("/assets/kriskart-signboard.png"),
    ]);

    // Cover-draw blurred candlelit Santa background
    const scale = Math.max(W / bg.width, H / bg.height);
    const dw = bg.width * scale;
    const dh = bg.height * scale;
    ctx.drawImage(bg, (W - dw) / 2, (H - dh) / 2, dw, dh);

    // Subtle dark emerald scrim for strong contrast
    const scrim = ctx.createLinearGradient(0, 0, 0, H);
    scrim.addColorStop(0, "rgba(4, 22, 16, 0.34)");
    scrim.addColorStop(1, "rgba(4, 18, 12, 0.62)");
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, H);

    // Draw Kriskart Secret Santa wooden signboard centered near top
    const bW = Math.min(640, W * 0.74);
    const bH = bW * (board.height / board.width);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.55)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;
    ctx.drawImage(board, (W - bW) / 2, 46, bW, bH);
    ctx.restore();

    // Draw gold-rimmed dark emerald pill with group name
    const label = (groupName || "Secret Santa").slice(0, 28);
    ctx.font = "700 44px Georgia, 'Times New Roman', serif";
    const textW = ctx.measureText(label).width;
    const pillW = Math.min(W - 100, Math.max(300, textW + 96));
    const pillH = 88;
    const pillX = (W - pillW) / 2;
    const pillY = 46 + bH + 34;

    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 44);
    ctx.fillStyle = "rgba(8, 28, 20, 0.88)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#e3c267";
    ctx.stroke();

    ctx.fillStyle = "#fef3c7";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, W / 2, pillY + pillH / 2 + 2);

    // Footer tagline
    ctx.font = "600 24px system-ui, -apple-system, sans-serif";
    ctx.fillStyle = "#fde68a";
    ctx.fillText("Tap the link to join & play Secret Santa!", W / 2, pillY + pillH + 54);

    // Golden frame around outer card
    ctx.strokeStyle = "rgba(227, 194, 103, 0.48)";
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, W - 24, H - 24);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) return null;
    return new File([blob], "kriskart-secret-santa-invite.png", { type: "image/png" });
  } catch {
    return null;
  }
}

export async function shareGroupInvite(code, groupName) {
  const name = groupName || "Secret Santa";
  const shareUrl = `${window.location.origin}/#/home?join=${encodeURIComponent(code)}&name=${encodeURIComponent(name)}`;
  const title = `KrisKart Secret Santa — ${name}`;
  const shortText = `Hey, you're invited to play Secret Santa in "${name}" on KrisKart!\nTap to join:`;
  const clipboardText = `${shortText} ${shareUrl}`;

  if (navigator.share) {
    try {
      const cardFile = await buildInviteCardFile(name);
      if (cardFile && navigator.canShare?.({ files: [cardFile] })) {
        await navigator.share({ title, text: `${shortText} ${shareUrl}`, files: [cardFile] });
        return;
      }
      // Note: Do NOT duplicate shareUrl inside text when passing url field!
      await navigator.share({ title, text: shortText, url: shareUrl });
      return;
    } catch (err) {
      if (err?.name === "AbortError") return;
    }
  }

  try {
    await navigator.clipboard?.writeText(clipboardText);
  } catch {}
}
