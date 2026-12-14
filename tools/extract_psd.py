#!/usr/bin/env python3
"""
KAITORA Game UI Production Asset Extractor & Review Generator
Extracts clean RGBA layers from source PSDs with full blend-mode/clipping/FX fidelity,
generates 4 interactive button states (normal/hover/pressed/disabled),
emits engine-ready design-tokens.json + tokens.css + manifest.json (9-slice metadata),
and builds visual contact sheets + interactive HTML review gallery per gate.
"""

from __future__ import annotations

import argparse
import io
import json
import math
import os
from dataclasses import dataclass, asdict
from pathlib import Path
from typing import Iterable, Optional

import numpy as np
from PIL import Image, ImageChops, ImageCms, ImageDraw, ImageEnhance, ImageFilter, ImageFont
from psd_tools import PSDImage
from psd_tools.composite import composite as psd_composite_raw
from psd_tools.constants import ColorMode, Resource

ROOT = Path(r"D:\UI-Game")
PSD_DIR = ROOT / "ui ux"
RENDER_DIR = PSD_DIR / "RENDER UIUX"
KIT_DIR = ROOT / "kaitora-ui-kit"
ASSETS_DIR = KIT_DIR / "assets"
TOKENS_DIR = KIT_DIR / "tokens"
REVIEW_DIR = KIT_DIR / "review"

_PSD_CACHE: dict[str, PSDImage] = {}
_SWOP_PROFILE_PATH = r"C:\Windows\System32\spool\drivers\color\RSWOP.icm"
_SRGB_PROFILE = ImageCms.createProfile("sRGB")
_CMYK_TRANSFORM_CACHE: dict[bytes, ImageCms.ImageCmsTransform] = {}


def _get_cmyk_to_srgb_transform(icc_bytes: Optional[bytes]) -> Optional[ImageCms.ImageCmsTransform]:
    key = icc_bytes if icc_bytes else b"__DEFAULT_SWOP__"
    if key in _CMYK_TRANSFORM_CACHE:
        return _CMYK_TRANSFORM_CACHE[key]
    try:
        if icc_bytes:
            src_prof = ImageCms.ImageCmsProfile(io.BytesIO(icc_bytes))
        elif os.path.exists(_SWOP_PROFILE_PATH):
            src_prof = ImageCms.getOpenProfile(_SWOP_PROFILE_PATH)
        else:
            return None
        flags = getattr(ImageCms, "FLAGS_BLACKPOINTCOMPENSATION", 0)
        intent = getattr(ImageCms.Intent, "RELATIVE_COLORIMETRIC", 1)
        xform = ImageCms.buildTransformFromOpenProfiles(
            src_prof, _SRGB_PROFILE, "CMYK", "RGB", renderingIntent=intent, flags=flags
        )
        _CMYK_TRANSFORM_CACHE[key] = xform
        return xform
    except Exception:
        return None


def load_psd(name: str) -> PSDImage:
    if name not in _PSD_CACHE:
        _PSD_CACHE[name] = PSDImage.open(PSD_DIR / name)
    return _PSD_CACHE[name]


def trim_alpha(img: Image.Image, pad: int = 2, alpha_thresh: int = 4) -> tuple[Image.Image, tuple[int, int, int, int]]:
    """Trim transparent margins while preserving optional padding."""
    rgba = img.convert("RGBA")
    alpha = rgba.getchannel("A")
    mask = alpha.point(lambda a: 255 if a > alpha_thresh else 0)
    bbox = mask.getbbox()
    if bbox is None:
        return Image.new("RGBA", (1, 1), (0, 0, 0, 0)), (0, 0, 1, 1)
    x0 = max(0, bbox[0] - pad)
    y0 = max(0, bbox[1] - pad)
    x1 = min(rgba.width, bbox[2] + pad)
    y1 = min(rgba.height, bbox[3] + pad)
    return rgba.crop((x0, y0, x1, y1)), (x0, y0, x1, y1)


def composite_layer_indices(
    psd_name: str,
    indices: Iterable[int],
    crop_box: Optional[tuple[int, int, int, int]] = None,
    trim: bool = True,
    pad: int = 2,
    alpha_thresh: int = 4,
    ignore_visibility: bool = False,
    fx_margin: int = 40,
) -> Image.Image:
    """
    Composite specific top-level PSD layers (by index) onto TRUE transparent RGBA.
    Properly preserves alpha + ICC color accuracy for both RGB and CMYK PSD documents,
    and restricts compositing to a tight viewport around the target layers for 10-20x speed.
    """
    psd = load_psd(psd_name)
    idx_set = set(indices)
    allowed_ids: set[int] = set()
    target_layers = []

    def collect(layer):
        allowed_ids.add(id(layer))
        if layer.is_group():
            for child in layer:
                collect(child)

    for i, layer in enumerate(psd):
        if i in idx_set:
            target_layers.append(layer)
            collect(layer)

    # Compute tight viewport to avoid rendering full 2560x1440 canvas per icon
    if crop_box is not None:
        vp = (
            max(0, crop_box[0]),
            max(0, crop_box[1]),
            min(psd.width, crop_box[2]),
            min(psd.height, crop_box[3]),
        )
    else:
        xs0, ys0, xs1, ys1 = [], [], [], []
        for l in target_layers:
            b = l.bbox
            if b[2] > b[0] and b[3] > b[1]:
                xs0.append(b[0])
                ys0.append(b[1])
                xs1.append(b[2])
                ys1.append(b[3])
        if xs0:
            vp = (
                max(0, min(xs0) - fx_margin),
                max(0, min(ys0) - fx_margin),
                min(psd.width, max(xs1) + fx_margin),
                min(psd.height, max(ys1) + fx_margin),
            )
        else:
            vp = (0, 0, psd.width, psd.height)

    def lfilter(layer):
        if id(layer) not in allowed_ids:
            return False
        return True if ignore_visibility else layer.is_visible()

    if psd.color_mode == ColorMode.CMYK:
        color, _, alpha = psd_composite_raw(
            psd,
            color=1.0,
            alpha=0.0,
            viewport=vp,
            layer_filter=lfilter,
            force=True,
        )
        cmyk_u8 = np.clip(np.nan_to_num(color[:, :, :4], nan=1.0) * 255.0, 0, 255).astype(np.uint8)
        cmyk_img = ImageChops.invert(Image.fromarray(cmyk_u8, mode="CMYK"))
        icc = None
        if Resource.ICC_PROFILE in psd.image_resources:
            icc = psd.image_resources.get_data(Resource.ICC_PROFILE)
        xform = _get_cmyk_to_srgb_transform(icc)
        rgb_img = ImageCms.applyTransform(cmyk_img, xform) if xform else cmyk_img.convert("RGB")
        a_u8 = np.clip(np.nan_to_num(alpha[:, :, 0], nan=0.0) * 255.0, 0, 255).astype(np.uint8)
        comp = rgb_img.convert("RGBA")
        comp.putalpha(Image.fromarray(a_u8, mode="L"))
    else:
        comp = psd.composite(
            viewport=vp,
            force=True,
            color=1.0,
            alpha=0.0,
            layer_filter=lfilter,
            ignore_preview=True,
        ).convert("RGBA")

    if trim:
        comp, _ = trim_alpha(comp, pad=pad, alpha_thresh=alpha_thresh)
    return comp


def make_button_states(normal: Image.Image) -> dict[str, Image.Image]:
    """Generate AAA-style hover, pressed, and disabled variants from a clean RGBA button."""
    normal = normal.convert("RGBA")
    r, g, b, a = normal.split()
    rgb = Image.merge("RGB", (r, g, b))

    # Hover: warm golden radiance lift + soft outer glow along alpha
    hover_rgb = ImageEnhance.Brightness(rgb).enhance(1.13)
    hover_rgb = ImageEnhance.Color(hover_rgb).enhance(1.10)
    hover_rgb = ImageEnhance.Contrast(hover_rgb).enhance(1.04)
    # Subtle warm gold highlight tint on opaque pixels
    warm_tint = Image.new("RGB", rgb.size, (255, 224, 150))
    hover_rgb = Image.blend(hover_rgb, warm_tint, 0.08)
    hover_fg = Image.merge("RGBA", (*hover_rgb.split(), a))

    # Add subtle golden halo without expanding dimensions excessively
    glow_alpha = a.filter(ImageFilter.GaussianBlur(radius=4)).point(lambda v: min(255, int(v * 0.55)))
    glow_layer = Image.new("RGBA", normal.size, (255, 212, 118, 0))
    glow_layer.putalpha(glow_alpha)
    hover = Image.alpha_composite(glow_layer, hover_fg)

    # Pressed: darker, slightly punchier contrast + inner top shadow feel
    press_rgb = ImageEnhance.Brightness(rgb).enhance(0.82)
    press_rgb = ImageEnhance.Contrast(press_rgb).enhance(1.08)
    press_rgb = ImageEnhance.Color(press_rgb).enhance(1.05)
    pressed = Image.merge("RGBA", (*press_rgb.split(), a))

    # Disabled: weathered parchment/stone desaturation + lowered opacity
    dis_rgb = ImageEnhance.Color(rgb).enhance(0.16)
    dis_rgb = ImageEnhance.Brightness(dis_rgb).enhance(0.76)
    dis_rgb = ImageEnhance.Contrast(dis_rgb).enhance(0.88)
    dis_a = a.point(lambda v: int(v * 0.72))
    disabled = Image.merge("RGBA", (*dis_rgb.split(), dis_a))

    return {
        "normal": normal,
        "hover": hover,
        "pressed": pressed,
        "disabled": disabled,
    }


def build_clean_loading_bar() -> dict[str, Image.Image]:
    """
    Build modular clean loading bar assets from RENDER UIUX/20.png (2133x851)
    so the UI can animate 0%..100% cleanly with dynamic text:
    - loading_bar_reference.png (trimmed original 75% bar with VFX)
    - loading_bar_frame_empty.png (chamfered gold frame + clean dark interior track, no text)
    - loading_bar_fill_energy.png (clean glowing blue energy fill bar, no text)
    - loading_bar_spark_head.png (glowing spark/flare head for the leading edge)
    """
    src = Image.open(RENDER_DIR / "20.png").convert("RGBA")
    ref_trimmed, bbox = trim_alpha(src, pad=6, alpha_thresh=6)

    # Locate the horizontal bar itself inside 20.png (around y=380..455)
    # Find rows with widest opaque span (> 1500px) to locate exact bar top/bottom
    alpha = src.getchannel("A")
    bar_rows = []
    for y in range(src.height):
        row = alpha.crop((0, y, src.width, y + 1))
        rb = row.getbbox()
        if rb and (rb[2] - rb[0]) > 1700:
            bar_rows.append((y, rb[0], rb[2]))

    if bar_rows:
        y_top = bar_rows[0][0]
        y_bot = bar_rows[-1][0] + 1
        x_left = min(r[1] for r in bar_rows)
        x_right = max(r[2] for r in bar_rows)
    else:
        x_left, y_top, x_right, y_bot = 70, 388, 2095, 452

    bar_crop = src.crop((x_left, y_top, x_right, y_bot))
    bw, bh = bar_crop.size

    # Reconstruct clean empty frame:
    # Right portion (x = 76%..95%) is clean black interior + gold top/bottom rim!
    # Left cap is 0..95px, right cap is (bw-95)..bw.
    cap_w = 96
    empty_frame = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
    # Tile clean dark middle slice from x = int(bw*0.77) to int(bw*0.92)
    clean_dark_x0 = int(bw * 0.77)
    clean_dark_x1 = int(bw * 0.92)
    dark_tile = bar_crop.crop((clean_dark_x0, 0, clean_dark_x1, bh))
    tw = dark_tile.width
    x = cap_w
    while x < bw - cap_w:
        paste_w = min(tw, (bw - cap_w) - x)
        empty_frame.paste(dark_tile.crop((0, 0, paste_w, bh)), (x, 0))
        x += paste_w

    # Right cap is already clean dark + gold corner! Mirror it for left cap so left cap has NO blue bleed!
    right_cap = bar_crop.crop((bw - cap_w, 0, bw, bh))
    left_cap = right_cap.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    empty_frame.paste(left_cap, (0, 0))
    empty_frame.paste(right_cap, (bw - cap_w, 0))

    # Reconstruct clean blue energy fill strip (inside the gold borders, margin ~12px top/bottom, ~66px left/right)
    inner_top = max(8, int(bh * 0.22))
    inner_bot = min(bh - 8, int(bh * 0.78))
    # Clean blue energy without "75%" text lives around x = int(bw*0.08)..int(bw*0.44)
    fill_sample = bar_crop.crop((int(bw * 0.08), inner_top, int(bw * 0.44), inner_bot))
    # Tile seamlessly (ping-pong mirror) across full inner bar width
    inner_w = bw - 120
    inner_h = inner_bot - inner_top
    fill_strip = Image.new("RGBA", (inner_w, inner_h), (0, 0, 0, 0))
    sample_flip = fill_sample.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    sw = fill_sample.width
    cx = 0
    toggle = False
    while cx < inner_w:
        piece = sample_flip if toggle else fill_sample
        pw = min(sw, inner_w - cx)
        fill_strip.paste(piece.crop((0, 0, pw, inner_h)), (cx, 0))
        cx += pw
        toggle = not toggle

    # Extract clean arcane spark head (suppress horizontal dark-gold bar pixels, keep pure blue-white glow)
    spark_cx = x_left + int(bw * 0.695)
    spark_cy = (y_top + y_bot) // 2
    spark_r_x = 170
    spark_r_y = 130
    spark_raw = src.crop((
        max(0, spark_cx - spark_r_x),
        max(0, spark_cy - spark_r_y),
        min(src.width, spark_cx + spark_r_x),
        min(src.height, spark_cy + spark_r_y),
    ))
    arr = np.asarray(spark_raw, dtype=np.float32)
    # Keep pixels that are bright white-cyan-blue (b >= r - 20) OR very bright core; suppress dark/gold frame bars
    rr, gg, bb, aa = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2], arr[:, :, 3]
    lum = (rr + gg + bb) / 3.0
    is_gold_bar = (rr > bb + 24.0) & (lum < 215.0)
    is_dark_track = (lum < 55.0)
    keep = (~is_gold_bar) & (~is_dark_track)

    sh2, sw2 = arr.shape[:2]
    yy, xx = np.mgrid[0:sh2, 0:sw2]
    dy = (yy - sh2 / 2.0) / (sh2 / 2.0)
    dx = (xx - sw2 / 2.0) / (sw2 / 2.0)
    dist = np.hypot(dx, dy)
    radial = np.clip(1.0 - np.clip((dist - 0.25) / 0.72, 0.0, 1.0), 0.0, 1.0) ** 2

    # Brightness-driven alpha so it composites cleanly as an additive/screen energy flare
    glow_strength = np.clip((np.maximum(bb, lum) - 45.0) / 190.0, 0.0, 1.0)
    clean_alpha = np.where(keep, aa * radial * glow_strength, 0.0)
    out_arr = arr.copy()
    out_arr[:, :, 3] = np.clip(clean_alpha, 0, 255)
    spark_head = Image.fromarray(out_arr.astype(np.uint8), mode="RGBA")
    spark_head = spark_head.filter(ImageFilter.GaussianBlur(radius=0.8))
    spark_head, _ = trim_alpha(spark_head, pad=4, alpha_thresh=4)

    return {
        "reference": ref_trimmed,
        "frame_empty": empty_frame,
        "fill_energy": fill_strip,
        "spark_head": spark_head,
    }


@dataclass
class AssetEntry:
    id: str
    gate: int
    category: str
    rel_path: str
    width: int
    height: int
    source_psd: str
    notes: str
    nine_slice: Optional[dict[str, int]] = None
    states: Optional[dict[str, str]] = None


def save_asset(
    img: Image.Image,
    rel_path: str,
    entries: list[AssetEntry],
    *,
    asset_id: str,
    gate: int,
    category: str,
    source_psd: str,
    notes: str,
    nine_slice: Optional[dict[str, int]] = None,
    generate_states: bool = False,
) -> AssetEntry:
    out_path = ASSETS_DIR / rel_path
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(out_path, optimize=True)

    states_map: Optional[dict[str, str]] = None
    if generate_states:
        states_map = {"normal": f"assets/{rel_path}"}
        stem = out_path.stem
        if stem.endswith("_normal"):
            base_stem = stem[:-7]
        else:
            base_stem = stem
        variants = make_button_states(img)
        for st_name in ("hover", "pressed", "disabled"):
            st_rel = str(Path(rel_path).parent / f"{base_stem}_{st_name}.png").replace("\\", "/")
            st_path = ASSETS_DIR / st_rel
            variants[st_name].save(st_path, optimize=True)
            states_map[st_name] = f"assets/{st_rel}"

    entry = AssetEntry(
        id=asset_id,
        gate=gate,
        category=category,
        rel_path=f"assets/{rel_path}".replace("\\", "/"),
        width=img.width,
        height=img.height,
        source_psd=source_psd,
        notes=notes,
        nine_slice=nine_slice,
        states=states_map,
    )
    entries.append(entry)
    return entry


def write_design_tokens() -> dict:
    """Emit authoritative KAITORA design tokens (JSON + CSS variables)."""
    TOKENS_DIR.mkdir(parents=True, exist_ok=True)
    tokens = {
        "project": "KAITORA",
        "referenceResolution": {"width": 2560, "height": 1440, "aspect": "16:9"},
        "safeArea": {
            "desktop16x9": {"top": 48, "right": 64, "bottom": 48, "left": 64},
            "ultrawide21x9": {"maxHudWidth": 2560, "centerAnchor": True},
            "consoleTV": {"overscanPercent": 5},
        },
        "colors": {
            "surface": {
                "washiLight": "#F7EED7",
                "washiMid": "#EAD8B6",
                "washiWarm": "#DEC393",
                "parchmentDialog": "#EDE2C8",
                "panelDarkBronze": "#4A3121",
                "panelDarkBronzeAlpha": "rgba(62, 38, 22, 0.88)",
                "settingsRow": "#7C5842",
                "settingsControlBg": "#322219",
                "slotLocked": "#6B563B",
            },
            "accent": {
                "goldBright": "#F5D993",
                "goldHairline": "#D4AE66",
                "goldDeep": "#9E7438",
                "ctaOrangeStart": "#C86A28",
                "ctaOrangeEnd": "#8C3B1A",
                "ctaCrimsonStart": "#AE384B",
                "ctaCrimsonEnd": "#7D2336",
                "menuTealStart": "#278192",
                "menuTealEnd": "#1B5E6F",
                "questEmeraldStart": "#45B99C",
                "questEmeraldEnd": "#1E6F64",
            },
            "semantic": {
                "hpRed": "#D6422C",
                "hpRedBright": "#F06A4E",
                "mpBlue": "#2E4FA3",
                "mpBlueBright": "#4C8BE8",
                "statPositive": "#347B50",
                "statPositiveLight": "#63C685",
                "statHighlight": "#D99A3E",
                "danger": "#C83B3B",
                "vramUsed": "#F3EFE6",
                "vramBudget": "#8F7D6C",
            },
            "text": {
                "onParchmentPrimary": "#3D2618",
                "onParchmentSecondary": "#6E523C",
                "onDarkPrimary": "#FBF3E0",
                "onDarkSecondary": "#D9C6A3",
                "onDarkMuted": "#A89375",
                "goldHeading": "#F3D388",
            },
            "rarity": {
                "epicPink": "#B85C79",
                "rareTeal": "#2E7A74",
                "uncommonBlue": "#3B6C82",
                "legendaryGold": "#D49A3A",
            },
        },
        "typography": {
            "displaySerif": "'Cormorant Garamond', 'Noto Serif', 'Times New Roman', Georgia, serif",
            "bodySerif": "'Noto Serif', 'Times New Roman', Georgia, serif",
            "calligraphyHero": "'Dancing Script', 'Playfair Display', Georgia, serif",
            "numericTabular": "'Cinzel', 'Noto Serif', 'Times New Roman', serif",
            "scalePx2560": {
                "screenTitle": 34,
                "ctaLabel": 42,
                "sectionHeading": 32,
                "menuButton": 30,
                "statLabel": 28,
                "body": 24,
                "caption": 20,
                "currencyValue": 26,
            },
        },
        "motion": {
            "hoverMs": 140,
            "pressMs": 80,
            "screenTransitionMs": 280,
            "easing": "cubic-bezier(0.22, 1, 0.36, 1)",
        },
        "engineExport": {
            "coordinateOrigin": "top-left",
            "units": "px",
            "unityPixelsPerUnit": 100,
            "unrealDrawAs": "Box (9-Slice)",
        },
    }

    (TOKENS_DIR / "design-tokens.json").write_text(
        json.dumps(tokens, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    css_lines = [
        "/* KAITORA Design Tokens — Auto-generated from source PSDs */",
        ":root {",
        "  --k-ref-w: 2560px;",
        "  --k-ref-h: 1440px;",
    ]
    for group_name, group_vals in tokens["colors"].items():
        for k, v in group_vals.items():
            css_lines.append(f"  --k-{group_name}-{k}: {v};")
    for k, v in tokens["typography"].items():
        if isinstance(v, str):
            css_lines.append(f"  --k-font-{k}: {v};")
    css_lines.extend([
        f"  --k-ease: {tokens['motion']['easing']};",
        f"  --k-hover-ms: {tokens['motion']['hoverMs']}ms;",
        f"  --k-press-ms: {tokens['motion']['pressMs']}ms;",
        "}",
        "",
    ])
    (TOKENS_DIR / "tokens.css").write_text("\n".join(css_lines), encoding="utf-8")
    return tokens


def extract_gate_1(entries: list[AssetEntry]) -> None:
    print("[Gate 1] Extracting Branding, Buttons, Frames, Currency & Loading Bar...")

    # --- BRANDING ---
    logo_wordmark = composite_layer_indices("logo.psd", [3], trim=True, pad=4)
    save_asset(
        logo_wordmark, "branding/kaitora_logo.png", entries,
        asset_id="kaitora_logo", gate=1, category="branding",
        source_psd="logo.psd [03:final]",
        notes="Transparent KAITORA 3D wordmark with glow/shadow FX",
    )

    app_icon = composite_layer_indices("logo.psd", [0, 1, 2, 3], trim=True, pad=6)
    save_asset(
        app_icon, "branding/kaitora_app_icon.png", entries,
        asset_id="kaitora_app_icon", gate=1, category="branding",
        source_psd="logo.psd [00..03]",
        notes="Framed rounded app icon (Akihiro + purple frame + logo)",
    )

    platform_icons = composite_layer_indices("ui ux 15.psd", [26], trim=True, pad=4)
    save_asset(
        platform_icons, "branding/platform_icons.png", entries,
        asset_id="platform_icons", gate=1, category="branding",
        source_psd="ui ux 15.psd [26:Layer 19]",
        notes="PC / PlayStation / Xbox white monochrome icons",
    )

    # --- NAVIGATION & HEADER ---
    # Left-docked header banner (clean: no text, no crest icon)
    header_banner = composite_layer_indices(
        "ui ux 1.psd", [19, 73],
        crop_box=(0, 48, 480, 142), trim=True, pad=2,
    )
    save_asset(
        header_banner, "frames_buttons/header_banner_frame.png", entries,
        asset_id="header_banner_frame", gate=1, category="frames_buttons",
        source_psd="ui ux 1.psd [19,73]",
        notes="Top-left screen title banner (clean, no text)",
        nine_slice={"top": 14, "right": 56, "bottom": 14, "left": 24},
    )

    header_crest = composite_layer_indices("ui ux 1.psd", [23], trim=True, pad=3)
    save_asset(
        header_crest, "frames_buttons/header_back_crest.png", entries,
        asset_id="header_back_crest", gate=1, category="frames_buttons",
        source_psd="ui ux 1.psd [23:ui-vang-trong-suot]",
        notes="Golden curved wave back-button emblem",
    )

    btn_help = composite_layer_indices("ui ux 1.psd", [79], trim=True, pad=3)
    save_asset(
        btn_help, "frames_buttons/btn_help_diamond_normal.png", entries,
        asset_id="btn_help_diamond", gate=1, category="frames_buttons",
        source_psd="ui ux 1.psd [79:Layer 25]",
        notes="Diamond help (?) button with 4 interactive states",
        generate_states=True,
    )

    settings_tabbar = composite_layer_indices("ui ux 17.psd", [7, 48], trim=True, pad=2)
    save_asset(
        settings_tabbar, "frames_buttons/header_tabbar_frame.png", entries,
        asset_id="header_tabbar_frame", gate=1, category="frames_buttons",
        source_psd="ui ux 17.psd [07,48]",
        notes="Symmetrical top tab bar frame for Settings (6 tabs)",
        nine_slice={"top": 14, "right": 58, "bottom": 14, "left": 58},
    )

    # --- CURRENCY PILLS & ICONS ---
    pill_gold = composite_layer_indices("ui ux 1.psd", [5, 6, 7], trim=True, pad=2)
    save_asset(
        pill_gold, "hud/currency_pill_gold.png", entries,
        asset_id="currency_pill_gold", gate=1, category="hud",
        source_psd="ui ux 1.psd [05,06,07]",
        notes="Gold currency pill with seigaiha waves (clean, no number/icon)",
        nine_slice={"top": 12, "right": 42, "bottom": 12, "left": 42},
    )

    pill_crystal = composite_layer_indices("ui ux 1.psd", [8, 9, 10], trim=True, pad=2)
    save_asset(
        pill_crystal, "hud/currency_pill_crystal.png", entries,
        asset_id="currency_pill_crystal", gate=1, category="hud",
        source_psd="ui ux 1.psd [08,09,10]",
        notes="Pink/Crystal currency pill with seigaiha waves (clean)",
        nine_slice={"top": 12, "right": 42, "bottom": 12, "left": 42},
    )

    pill_shard = composite_layer_indices("ui ux 1.psd", [24, 25, 26], trim=True, pad=2)
    save_asset(
        pill_shard, "hud/currency_pill_shard.png", entries,
        asset_id="currency_pill_shard", gate=1, category="hud",
        source_psd="ui ux 1.psd [24,25,26]",
        notes="Teal/Shard currency pill with seigaiha waves (clean)",
        nine_slice={"top": 12, "right": 42, "bottom": 12, "left": 42},
    )

    icon_gold = composite_layer_indices("ui ux 1.psd", [20], trim=True, pad=3)
    save_asset(
        icon_gold, "icons/icon_currency_gold.png", entries,
        asset_id="icon_currency_gold", gate=1, category="icons",
        source_psd="ui ux 1.psd [20]",
        notes="Tomoe gold coin icon",
    )

    icon_crystal = composite_layer_indices("ui ux 3.psd", [25], trim=True, pad=3)
    save_asset(
        icon_crystal, "icons/icon_currency_crystal.png", entries,
        asset_id="icon_currency_crystal", gate=1, category="icons",
        source_psd="ui ux 3.psd [25]",
        notes="Ice/spirit crystal currency icon (high-res from Enhance CTA)",
    )

    icon_shard = composite_layer_indices("ui ux 1.psd", [50], trim=True, pad=3)
    save_asset(
        icon_shard, "icons/icon_currency_shard.png", entries,
        asset_id="icon_currency_shard", gate=1, category="icons",
        source_psd="ui ux 1.psd [50]",
        notes="Magenta spirit shard currency icon",
    )

    # --- CTA & MENU BUTTONS (ALL CLEAN + 4 STATES) ---
    # Primary Orange CTA (clean, no text) from ui ux 1.psd [1, 2, 22]
    btn_cta_primary = composite_layer_indices(
        "ui ux 1.psd", [1, 2, 22],
        crop_box=(2050, 1230, 2560, 1440), trim=True, pad=6,
    )
    # Wait: ui ux 1.psd right edge clips at x=2560? Let's check bbox: layer 9 is 657px wide at x=2091 -> 2748!
    # Actually ui ux 16.psd [29, 30] or ui ux 2.psd [20, 21, 22] is 100% INSIDE the canvas!
    # Let's check ui ux 2.psd [20, 21, 22]: @1945,1220 width 541 -> x1=2486 < 2560! Completely unclipped!
    btn_cta_primary_unclipped = composite_layer_indices("ui ux 2.psd", [20, 21, 22], trim=True, pad=6)
    save_asset(
        btn_cta_primary_unclipped, "frames_buttons/btn_cta_primary_normal.png", entries,
        asset_id="btn_cta_primary", gate=1, category="frames_buttons",
        source_psd="ui ux 2.psd [20,21,22]",
        notes="Primary ornamental orange-gold CTA button (clean, unclipped, 4 states)",
        nine_slice={"top": 26, "right": 76, "bottom": 26, "left": 76},
        generate_states=True,
    )

    # Secondary Crimson CTA (Enhance button, clean without text/icon) from ui ux 3.psd [18..23]
    btn_cta_crimson = composite_layer_indices("ui ux 3.psd", [18, 19, 20, 21, 22, 23], trim=True, pad=6)
    save_asset(
        btn_cta_crimson, "frames_buttons/btn_cta_crimson_normal.png", entries,
        asset_id="btn_cta_crimson", gate=1, category="frames_buttons",
        source_psd="ui ux 3.psd [18..23]",
        notes="Crimson ornamental CTA button (Enhance/Special, clean, 4 states)",
        nine_slice={"top": 28, "right": 82, "bottom": 28, "left": 82},
        generate_states=True,
    )

    # Title Menu Active Orange Button from ui ux 15.psd [4, 21]
    btn_menu_active = composite_layer_indices("ui ux 15.psd", [4, 21], trim=True, pad=5)
    save_asset(
        btn_menu_active, "frames_buttons/btn_menu_active_normal.png", entries,
        asset_id="btn_menu_active", gate=1, category="frames_buttons",
        source_psd="ui ux 15.psd [04,21]",
        notes="Main Menu highlighted orange button (clean, 4 states)",
        nine_slice={"top": 18, "right": 36, "bottom": 18, "left": 36},
        generate_states=True,
    )

    # Title Menu Default Teal Button from ui ux 15.psd [11, 22]
    btn_menu_teal = composite_layer_indices("ui ux 15.psd", [11, 22], trim=True, pad=5)
    save_asset(
        btn_menu_teal, "frames_buttons/btn_menu_teal_normal.png", entries,
        asset_id="btn_menu_teal", gate=1, category="frames_buttons",
        source_psd="ui ux 15.psd [11,22]",
        notes="Main Menu default teal button (clean, 4 states)",
        nine_slice={"top": 16, "right": 32, "bottom": 16, "left": 32},
        generate_states=True,
    )

    # Settings Dark Secondary Button (crop left single button from ui ux 17.psd [18] @320..687)
    btn_dark_sec = composite_layer_indices(
        "ui ux 17.psd", [18],
        crop_box=(316, 1245, 692, 1345), trim=True, pad=4,
    )
    save_asset(
        btn_dark_sec, "frames_buttons/btn_dark_secondary_normal.png", entries,
        asset_id="btn_dark_secondary", gate=1, category="frames_buttons",
        source_psd="ui ux 17.psd [18 crop left]",
        notes="Dark umber secondary button (Reset/Cancel, clean, 4 states)",
        nine_slice={"top": 14, "right": 18, "bottom": 14, "left": 18},
        generate_states=True,
    )

    # Settings Gold Confirm Button from ui ux 17.psd [21]
    btn_gold_confirm = composite_layer_indices("ui ux 17.psd", [21], trim=True, pad=4)
    save_asset(
        btn_gold_confirm, "frames_buttons/btn_gold_confirm_normal.png", entries,
        asset_id="btn_gold_confirm", gate=1, category="frames_buttons",
        source_psd="ui ux 17.psd [21:apply_Viền_nút]",
        notes="Dark bronze + gold border confirm button (Apply/Confirm, clean, 4 states)",
        nine_slice={"top": 14, "right": 18, "bottom": 14, "left": 18},
        generate_states=True,
    )

    # Item Nameplate Banner (clean without text) from ui ux 3.psd [127, 143]
    banner_item_name = composite_layer_indices("ui ux 3.psd", [127, 143], trim=True, pad=4)
    save_asset(
        banner_item_name, "frames_buttons/banner_item_name.png", entries,
        asset_id="banner_item_name", gate=1, category="frames_buttons",
        source_psd="ui ux 3.psd [127,143]",
        notes="Ornamental orange diamond-end item title plate (clean)",
        nine_slice={"top": 16, "right": 34, "bottom": 16, "left": 34},
    )

    # --- DIALOGUE, PANELS, SCROLLBAR, SLIDER & ARROWS ---
    # Crop Layer 4 cleanly to bottom parchment dialogue container (y=1030..1440) excluding upper stray grunge
    panel_dialogue = composite_layer_indices(
        "ui ux 6.psd", [4],
        crop_box=(0, 1030, 2560, 1440), trim=True, pad=2,
    )
    save_asset(
        panel_dialogue, "frames_buttons/panel_dialogue_box.png", entries,
        asset_id="panel_dialogue_box", gate=1, category="frames_buttons",
        source_psd="ui ux 6.psd [04:Layer 4]",
        notes="Bottom parchment dialogue container with ornamental corner filigree",
        nine_slice={"top": 42, "right": 140, "bottom": 36, "left": 140},
    )

    banner_dialogue_name = composite_layer_indices("ui ux 6.psd", [7], trim=True, pad=2)
    save_asset(
        banner_dialogue_name, "frames_buttons/banner_dialogue_name.png", entries,
        asset_id="banner_dialogue_name", gate=1, category="frames_buttons",
        source_psd="ui ux 6.psd [07:03_Name_banner]",
        notes="Gradient gold speaker nameplate ribbon for dialogue box",
        nine_slice={"top": 12, "right": 120, "bottom": 12, "left": 28},
    )

    icon_dialogue_next = composite_layer_indices("ui ux 6.psd", [8], trim=True, pad=2)
    save_asset(
        icon_dialogue_next, "frames_buttons/icon_dialogue_next.png", entries,
        asset_id="icon_dialogue_next", gate=1, category="frames_buttons",
        source_psd="ui ux 6.psd [08:09_Next_arrow]",
        notes="Downward dialogue continue indicator arrow",
    )

    # Inventory panel shell & slots from ui ux 3.psd
    panel_inv = composite_layer_indices("ui ux 3.psd", [64, 65, 66, 115, 116], trim=True, pad=4)
    save_asset(
        panel_inv, "frames_buttons/panel_inventory_shell.png", entries,
        asset_id="panel_inventory_shell", gate=1, category="frames_buttons",
        source_psd="ui ux 3.psd [64,65,66,115,116]",
        notes="Parchment inventory panel frame + header/footer dividers (clean)",
        nine_slice={"top": 130, "right": 28, "bottom": 120, "left": 28},
    )

    slot_inv_empty = composite_layer_indices("ui ux 3.psd", [73, 74], trim=True, pad=2)
    save_asset(
        slot_inv_empty, "frames_buttons/slot_inv_empty.png", entries,
        asset_id="slot_inv_empty", gate=1, category="frames_buttons",
        source_psd="ui ux 3.psd [73,74]",
        notes="Standard square inventory slot frame",
        nine_slice={"top": 12, "right": 12, "bottom": 12, "left": 12},
    )

    slot_inv_epic = composite_layer_indices("ui ux 3.psd", [73, 74, 92, 93], trim=True, pad=2)
    save_asset(
        slot_inv_epic, "frames_buttons/slot_inv_rarity_epic.png", entries,
        asset_id="slot_inv_rarity_epic", gate=1, category="frames_buttons",
        source_psd="ui ux 3.psd [73,74,92,93]",
        notes="Inventory slot — Epic (pink/crimson seigaiha wave fill)",
        nine_slice={"top": 12, "right": 12, "bottom": 12, "left": 12},
    )

    slot_inv_rare = composite_layer_indices("ui ux 3.psd", [75, 76, 121, 122], trim=True, pad=2)
    save_asset(
        slot_inv_rare, "frames_buttons/slot_inv_rarity_rare.png", entries,
        asset_id="slot_inv_rarity_rare", gate=1, category="frames_buttons",
        source_psd="ui ux 3.psd [75,76,121,122]",
        notes="Inventory slot — Rare (blue-slate seigaiha wave fill)",
        nine_slice={"top": 12, "right": 12, "bottom": 12, "left": 12},
    )

    slot_inv_uncommon = composite_layer_indices("ui ux 3.psd", [81, 82, 129, 130], trim=True, pad=2)
    save_asset(
        slot_inv_uncommon, "frames_buttons/slot_inv_rarity_jade.png", entries,
        asset_id="slot_inv_rarity_jade", gate=1, category="frames_buttons",
        source_psd="ui ux 3.psd [81,82,129,130]",
        notes="Inventory slot — Jade/Uncommon (emerald seigaiha wave fill)",
        nine_slice={"top": 12, "right": 12, "bottom": 12, "left": 12},
    )

    # Settings single row, info card, scrollbar, stepper arrows from ui ux 17.psd
    settings_row = composite_layer_indices(
        "ui ux 17.psd", [1],
        crop_box=(316, 260, 1448, 370), trim=True, pad=2,
    )
    save_asset(
        settings_row, "frames_buttons/panel_settings_row.png", entries,
        asset_id="panel_settings_row", gate=1, category="frames_buttons",
        source_psd="ui ux 17.psd [01 crop row 1]",
        notes="Single bronze settings row frame with double hairline corners",
        nine_slice={"top": 18, "right": 24, "bottom": 18, "left": 24},
    )

    settings_info_card = composite_layer_indices(
        "ui ux 17.psd", [1],
        crop_box=(1484, 260, 2258, 1185), trim=True, pad=2,
    )
    save_asset(
        settings_info_card, "frames_buttons/panel_settings_info.png", entries,
        asset_id="panel_settings_info", gate=1, category="frames_buttons",
        source_psd="ui ux 17.psd [01 crop right info panel]",
        notes="Settings description & preview container with ornamental corners",
        nine_slice={"top": 36, "right": 36, "bottom": 36, "left": 36},
    )

    scrollbar_track = composite_layer_indices("ui ux 17.psd", [10], trim=True, pad=2)
    save_asset(
        scrollbar_track, "frames_buttons/scrollbar_track.png", entries,
        asset_id="scrollbar_track", gate=1, category="frames_buttons",
        source_psd="ui ux 17.psd [10:Rãnh_cuộn]",
        notes="Vertical dark scrollbar track",
        nine_slice={"top": 8, "right": 4, "bottom": 8, "left": 4},
    )

    scrollbar_thumb = composite_layer_indices("ui ux 17.psd", [11], trim=True, pad=2)
    save_asset(
        scrollbar_thumb, "frames_buttons/scrollbar_thumb.png", entries,
        asset_id="scrollbar_thumb", gate=1, category="frames_buttons",
        source_psd="ui ux 17.psd [11:Nút_kéo_cuộn]",
        notes="Vertical gold/bronze scrollbar handle",
        nine_slice={"top": 8, "right": 3, "bottom": 8, "left": 3},
    )

    # Stepper arrows from ui ux 17.psd [38] (top row left & right arrows)
    stepper_left = composite_layer_indices(
        "ui ux 17.psd", [38],
        crop_box=(918, 290, 975, 345), trim=True, pad=3,
    )
    save_asset(
        stepper_left, "frames_buttons/stepper_arrow_left.png", entries,
        asset_id="stepper_arrow_left", gate=1, category="frames_buttons",
        source_psd="ui ux 17.psd [38 crop top-left]",
        notes="Settings stepper left chevron",
    )

    stepper_right = composite_layer_indices(
        "ui ux 17.psd", [38],
        crop_box=(1330, 290, 1390, 345), trim=True, pad=3,
    )
    save_asset(
        stepper_right, "frames_buttons/stepper_arrow_right.png", entries,
        asset_id="stepper_arrow_right", gate=1, category="frames_buttons",
        source_psd="ui ux 17.psd [38 crop top-right]",
        notes="Settings stepper right chevron",
    )

    # Carousel arrows from ui ux 16.psd [31, 32]
    arrow_left = composite_layer_indices("ui ux 16.psd", [31], trim=True, pad=4)
    save_asset(
        arrow_left, "frames_buttons/arrow_carousel_left.png", entries,
        asset_id="arrow_carousel_left", gate=1, category="frames_buttons",
        source_psd="ui ux 16.psd [31:072_DIEU_HUONG_Trai]",
        notes="Map carousel glowing left arrow",
    )

    arrow_right = composite_layer_indices("ui ux 16.psd", [32], trim=True, pad=4)
    save_asset(
        arrow_right, "frames_buttons/arrow_carousel_right.png", entries,
        asset_id="arrow_carousel_right", gate=1, category="frames_buttons",
        source_psd="ui ux 16.psd [32:073_DIEU_HUONG_Phai]",
        notes="Map carousel glowing right arrow",
    )

    # Slider knob + section ornament from ui ux 2.psd
    slider_knob = composite_layer_indices("ui ux 2.psd", [43], trim=True, pad=2)
    save_asset(
        slider_knob, "frames_buttons/slider_diamond_knob.png", entries,
        asset_id="slider_diamond_knob", gate=1, category="frames_buttons",
        source_psd="ui ux 2.psd [43:Layer 13]",
        notes="Diamond gold/cream slider thumb knob",
    )

    divider_ornament = composite_layer_indices("ui ux 2.psd", [95], trim=True, pad=2)
    save_asset(
        divider_ornament, "frames_buttons/divider_gold_ornament.png", entries,
        asset_id="divider_gold_ornament", gate=1, category="frames_buttons",
        source_psd="ui ux 2.psd [95:thanh-trang-tri]",
        notes="Ornamental gold heading underline/divider",
        nine_slice={"top": 4, "right": 80, "bottom": 4, "left": 80},
    )

    # --- LOADING BAR (CLEAN MODULAR) ---
    lb = build_clean_loading_bar()
    save_asset(
        lb["frame_empty"], "hud/loading_bar_frame_empty.png", entries,
        asset_id="loading_bar_frame_empty", gate=1, category="hud",
        source_psd="RENDER UIUX/20.png (reconstructed clean track)",
        notes="Clean chamfered gold loading frame with empty dark track (0% ready)",
        nine_slice={"top": 12, "right": 92, "bottom": 12, "left": 92},
    )
    save_asset(
        lb["fill_energy"], "hud/loading_bar_fill_energy.png", entries,
        asset_id="loading_bar_fill_energy", gate=1, category="hud",
        source_psd="RENDER UIUX/20.png (sampled clean fill)",
        notes="Seamless blue arcane energy fill strip (no baked % text)",
    )
    save_asset(
        lb["spark_head"], "hud/loading_bar_spark_head.png", entries,
        asset_id="loading_bar_spark_head", gate=1, category="hud",
        source_psd="RENDER UIUX/20.png (leading edge VFX)",
        notes="Leading-edge glowing energy flare for animated progress bar",
    )
    save_asset(
        lb["reference"], "hud/loading_bar_reference.png", entries,
        asset_id="loading_bar_reference", gate=1, category="hud",
        source_psd="RENDER UIUX/20.png",
        notes="Original 75% loading bar visual reference",
    )


def _draw_checkerboard(size: tuple[int, int], tile: int = 16) -> Image.Image:
    w, h = size
    bg = Image.new("RGBA", (w, h), (38, 34, 30, 255))
    draw = ImageDraw.Draw(bg)
    c2 = (52, 46, 40, 255)
    for y in range(0, h, tile):
        for x in range(0, w, tile):
            if ((x // tile) + (y // tile)) % 2 == 1:
                draw.rectangle([x, y, x + tile - 1, y + tile - 1], fill=c2)
    return bg


def _load_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for p in (
        r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arial.ttf",
        r"C:\Windows\Fonts\times.ttf",
    ):
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def resize_max(img: Image.Image, max_dim: int) -> Image.Image:
    """Proportionally downscale large 4K renders to a crisp engine-ready max dimension."""
    w, h = img.size
    if max(w, h) <= max_dim:
        return img
    scale = max_dim / float(max(w, h))
    nw = max(1, int(round(w * scale)))
    nh = max(1, int(round(h * scale)))
    return img.resize((nw, nh), Image.Resampling.LANCZOS)


def extract_gate_2(entries: list[AssetEntry]) -> None:
    print("[Gate 2] Extracting Combat HUD, Skill Tree, Weapons/Items, Icons & 3 Faction Crests...")

    # --- COMBAT HUD (ui ux 13.psd & ui ux 14.psd & ui ux 1.psd) ---
    hud_avatar_frame = composite_layer_indices("ui ux 1.psd", [54], trim=True, pad=4)
    save_asset(
        hud_avatar_frame, "hud/hud_avatar_frame_diamond.png", entries,
        asset_id="hud_avatar_frame_diamond", gate=2, category="hud",
        source_psd="ui ux 1.psd [54:Rectangle 1]",
        notes="Empty golden glowing diamond avatar frame for HUD & character selector",
    )

    hud_hp_mp_frame = composite_layer_indices("ui ux 13.psd", [8, 9, 10, 51], trim=True, pad=3)
    save_asset(
        hud_hp_mp_frame, "hud/hud_hp_mp_frame.png", entries,
        asset_id="hud_hp_mp_frame", gate=2, category="hud",
        source_psd="ui ux 13.psd [08,09,10,51]",
        notes="Chamfered gold HP/MP bar outer frame with wing accents",
        nine_slice={"top": 12, "right": 76, "bottom": 12, "left": 48},
    )

    hud_hp_track = composite_layer_indices("ui ux 13.psd", [44], trim=True, pad=1)
    save_asset(
        hud_hp_track, "hud/hud_hp_track_bg.png", entries,
        asset_id="hud_hp_track_bg", gate=2, category="hud",
        source_psd="ui ux 13.psd [44:09_Nen_thanh_sang]",
        notes="HP bar track/damaged background strip",
    )

    hud_hp_fill = composite_layer_indices("ui ux 13.psd", [45], trim=True, pad=1)
    save_asset(
        hud_hp_fill, "hud/hud_hp_fill.png", entries,
        asset_id="hud_hp_fill", gate=2, category="hud",
        source_psd="ui ux 13.psd [45:09_Nen_thanh_sang]",
        notes="Crimson-vermilion HP bar dynamic fill",
    )

    hud_mp_fill = composite_layer_indices("ui ux 13.psd", [52], trim=True, pad=1)
    save_asset(
        hud_mp_fill, "hud/hud_mp_fill.png", entries,
        asset_id="hud_mp_fill", gate=2, category="hud",
        source_psd="ui ux 13.psd [52:11_Dai_xanh_duoi]",
        notes="Deep cobalt MP/Energy bar dynamic fill",
    )

    hud_wheel_ring = composite_layer_indices("ui ux 13.psd", [7], trim=True, pad=4)
    save_asset(
        hud_wheel_ring, "hud/hud_skill_wheel_ring.png", entries,
        asset_id="hud_skill_wheel_ring", gate=2, category="hud",
        source_psd="ui ux 13.psd [07:Vòng trang trí]",
        notes="Radial sunburst decorative ring behind combat skill cluster",
    )

    hud_core_tiger = composite_layer_indices("ui ux 13.psd", [11], trim=True, pad=4)
    save_asset(
        hud_core_tiger, "hud/hud_skill_core_tiger_normal.png", entries,
        asset_id="hud_skill_core_tiger", gate=2, category="hud",
        source_psd="ui ux 13.psd [11:Layer 3]",
        notes="Primary basic-attack circular golden tiger medallion (4 states)",
        generate_states=True,
    )

    for orb_id, layer_idx, desc in [
        ("hud_skill_orb_lightning", 29, "Skill orb 1 — Crimson lightning strike (active glow)"),
        ("hud_skill_orb_vortex", 28, "Skill orb 2 — Burgundy triple-blade vortex"),
        ("hud_skill_orb_wave", 30, "Skill orb 3 — Cobalt crescent wave"),
        ("hud_skill_orb_fate", 31, "Skill orb 4 — Bronze fate dice"),
    ]:
        orb_img = composite_layer_indices("ui ux 13.psd", [layer_idx], trim=True, pad=4)
        save_asset(
            orb_img, f"hud/{orb_id}.png", entries,
            asset_id=orb_id, gate=2, category="hud",
            source_psd=f"ui ux 13.psd [{layer_idx:02d}]",
            notes=desc,
        )

    hud_auto = composite_layer_indices("ui ux 13.psd", [33], trim=True, pad=4)
    save_asset(
        hud_auto, "hud/hud_btn_auto_normal.png", entries,
        asset_id="hud_btn_auto", gate=2, category="hud",
        source_psd="ui ux 13.psd [33:Layer 12 copy]",
        notes="Circular Auto-combat toggle button (4 states)",
        generate_states=True,
    )

    hud_interact = composite_layer_indices("ui ux 13.psd", [32], trim=True, pad=4)
    save_asset(
        hud_interact, "hud/hud_btn_interact_normal.png", entries,
        asset_id="hud_btn_interact", gate=2, category="hud",
        source_psd="ui ux 13.psd [32:Layer 12]",
        notes="Circular Interact/Grab action button (4 states)",
        generate_states=True,
    )

    qs_active = composite_layer_indices("ui ux 13.psd", [43], trim=True, pad=4)
    save_asset(
        qs_active, "hud/hud_quickslot_active.png", entries,
        asset_id="hud_quickslot_active", gate=2, category="hud",
        source_psd="ui ux 13.psd [43:Kim cuong - vien vang]",
        notes="Active glowing diamond quick-item slot (empty)",
    )

    qs_idle = composite_layer_indices("ui ux 13.psd", [37], trim=True, pad=4)
    save_asset(
        qs_idle, "hud/hud_quickslot_idle.png", entries,
        asset_id="hud_quickslot_idle", gate=2, category="hud",
        source_psd="ui ux 13.psd [37:Kim cuong - vien vang copy]",
        notes="Secondary diamond quick-item slot (empty)",
    )

    quest_banner = composite_layer_indices("ui ux 13.psd", [47], trim=True, pad=2)
    save_asset(
        quest_banner, "hud/hud_quest_banner_emerald.png", entries,
        asset_id="hud_quest_banner_emerald", gate=2, category="hud",
        source_psd="ui ux 13.psd [47:Layer 15]",
        notes="Emerald gradient main-quest notification ribbon (clean)",
        nine_slice={"top": 12, "right": 140, "bottom": 12, "left": 24},
    )

    quest_torii = composite_layer_indices("ui ux 13.psd", [48], trim=True, pad=3)
    save_asset(
        quest_torii, "hud/hud_quest_icon_torii.png", entries,
        asset_id="hud_quest_icon_torii", gate=2, category="hud",
        source_psd="ui ux 13.psd [48]",
        notes="Golden glowing Torii gate emblem for Adventure quest banner",
    )

    quest_area = composite_layer_indices("ui ux 13.psd", [54], trim=True, pad=2)
    save_asset(
        quest_area, "hud/hud_quest_icon_area.png", entries,
        asset_id="hud_quest_icon_area", gate=2, category="hud",
        source_psd="ui ux 13.psd [54]",
        notes="Spiral emblem for Area quest tracker",
    )

    quest_comm = composite_layer_indices("ui ux 13.psd", [53], trim=True, pad=2)
    save_asset(
        quest_comm, "hud/hud_quest_icon_commission.png", entries,
        asset_id="hud_quest_icon_commission", gate=2, category="hud",
        source_psd="ui ux 13.psd [53]",
        notes="Lotus emblem for Commission quest tracker",
    )

    sub_gold = composite_layer_indices("ui ux 13.psd", [34], trim=True, pad=2)
    save_asset(
        sub_gold, "hud/hud_subtitle_plate_gold.png", entries,
        asset_id="hud_subtitle_plate_gold", gate=2, category="hud",
        source_psd="ui ux 13.psd [34:Nền bảng thông tin]",
        notes="Warm golden translucent combat subtitle backdrop",
        nine_slice={"top": 18, "right": 160, "bottom": 18, "left": 160},
    )

    sub_teal = composite_layer_indices("ui ux 14.psd", [31], trim=True, pad=2)
    save_asset(
        sub_teal, "hud/hud_subtitle_plate_teal.png", entries,
        asset_id="hud_subtitle_plate_teal", gate=2, category="hud",
        source_psd="ui ux 14.psd [31:Nền bảng thông tin]",
        notes="Teal translucent world-map subtitle backdrop",
        nine_slice={"top": 18, "right": 160, "bottom": 18, "left": 160},
    )

    # --- SKILL TREE & ENHANCEMENT FRAMES (ui ux 4.psd, ui ux 3.psd, ui ux 1.psd) ---
    st_medallion = composite_layer_indices("ui ux 4.psd", [89], trim=True, pad=4)
    save_asset(
        st_medallion, "hud/skilltree_medallion_center.png", entries,
        asset_id="skilltree_medallion_center", gate=2, category="hud",
        source_psd="ui ux 4.psd [89:Layer 5]",
        notes="Central golden tiger/lotus crest medallion for Skill Tree",
    )

    st_mandala = composite_layer_indices("ui ux 4.psd", [8, 9, 10, 11, 12, 13], trim=True, pad=4)
    save_asset(
        st_mandala, "hud/skilltree_mandala_rings.png", entries,
        asset_id="skilltree_mandala_rings", gate=2, category="hud",
        source_psd="ui ux 4.psd [08..13]",
        notes="Concentric golden orbit rings, radial dial & hexagram lines",
    )

    st_node_locked = composite_layer_indices("ui ux 4.psd", [7], trim=True, pad=3)
    save_asset(
        st_node_locked, "hud/skilltree_node_locked.png", entries,
        asset_id="skilltree_node_locked", gate=2, category="hud",
        source_psd="ui ux 4.psd [07]",
        notes="Circular locked skill tree node with padlock",
    )

    st_node_sel = composite_layer_indices("ui ux 4.psd", [24, 25], trim=True, pad=3)
    save_asset(
        st_node_sel, "hud/skilltree_node_selected_ring.png", entries,
        asset_id="skilltree_node_selected_ring", gate=2, category="hud",
        source_psd="ui ux 4.psd [24,25]",
        notes="Glowing scalloped golden selection ring for active skill node",
    )

    st_pts_badge = composite_layer_indices("ui ux 4.psd", [77, 78, 79], trim=True, pad=3)
    save_asset(
        st_pts_badge, "hud/skilltree_points_badge.png", entries,
        asset_id="skilltree_points_badge", gate=2, category="hud",
        source_psd="ui ux 4.psd [77,78,79]",
        notes="Diamond cream/bronze skill points counter badge (clean, no digit)",
    )

    st_btn_exit = composite_layer_indices("ui ux 4.psd", [83], trim=True, pad=3)
    save_asset(
        st_btn_exit, "hud/icon_exit_door.png", entries,
        asset_id="icon_exit_door", gate=2, category="hud",
        source_psd="ui ux 4.psd [83:Thoát · nét đồng]",
        notes="Bronze exit/close door icon for side panels",
    )

    enh_diamond = composite_layer_indices("ui ux 3.psd", [56], trim=True, pad=4)
    save_asset(
        enh_diamond, "hud/enhance_diamond_frame.png", entries,
        asset_id="enhance_diamond_frame", gate=2, category="hud",
        source_psd="ui ux 3.psd [56:Layer 9]",
        notes="Large golden diamond weapon enhancement frame (empty)",
    )

    # Layer 53 contains two identical ray rings. Export one centered around (569, 437).
    enh_rays = composite_layer_indices("ui ux 3.psd", [53], crop_box=(345, 213, 793, 661), trim=False)
    save_asset(
        enh_rays, "hud/enhance_material_rays.png", entries,
        asset_id="enhance_material_rays", gate=2, category="hud",
        source_psd="ui ux 3.psd [53: left ring]",
        notes="Gold rays centered on a single enhancement material socket",
    )

    enh_mat_slot = composite_layer_indices("ui ux 3.psd", [60], trim=True, pad=4)
    save_asset(
        enh_mat_slot, "hud/enhance_material_slot.png", entries,
        asset_id="enhance_material_slot", gate=2, category="hud",
        source_psd="ui ux 3.psd [60:Layer 15]",
        notes="Ornate circular enhancement material slot ring",
    )

    enh_mat_plus = composite_layer_indices("ui ux 3.psd", [60, 139, 140], trim=True, pad=4)
    save_asset(
        enh_mat_plus, "hud/enhance_material_slot_plus.png", entries,
        asset_id="enhance_material_slot_plus", gate=2, category="hud",
        source_psd="ui ux 3.psd [60,139,140]",
        notes="Empty circular enhancement material slot with + icon",
    )

    enh_arrow = composite_layer_indices("ui ux 3.psd", [144], trim=True, pad=3)
    save_asset(
        enh_arrow, "hud/enhance_arrow_upgrade.png", entries,
        asset_id="enhance_arrow_upgrade", gate=2, category="hud",
        source_psd="ui ux 3.psd [144:Layer 20 copy]",
        notes="Crimson-orange double chevron upgrade arrow (+8 >> +9)",
    )

    equip_circle = composite_layer_indices("ui ux 1.psd", [46], trim=True, pad=4)
    save_asset(
        equip_circle, "hud/equip_slot_circle.png", entries,
        asset_id="equip_slot_circle", gate=2, category="hud",
        source_psd="ui ux 1.psd [46:Rectangle 1 copy 7]",
        notes="Circular warm-glowing equipment slot frame (Character Sheet)",
    )

    # --- 4K WEAPONS & ITEMS (VUKHI.psd + ui ux 1.psd) ---
    vukhi_map = [
        (1, "item_weapon_bow", "Ornate spirit bow (cung, from VUKHI.psd)"),
        (2, "item_treasure_chest", "Imperial purple-gold treasure chest (ruong)"),
        (3, "item_pipe_kiseru", "Imperial ceremonial pipe / Tẩu thuốc (tauthuoc)"),
        (4, "item_weapon_mikaela", "Đại Đao / Thương Mikaela spirit blade (thuong)"),
        (5, "item_bound_scroll", "Bound talisman scroll / relic bundle (trong)"),
        (6, "item_dragon_egg", "Iridescent golden dragon egg (trungrong)"),
        (7, "item_weapon_staff", "Ceremonial spirit staff (truong)"),
        (8, "item_jade_necklace", "Jade prayer beads necklace (vongco)"),
    ]
    for idx, iid, desc in vukhi_map:
        raw_item = composite_layer_indices("VUKHI.psd", [idx], trim=True, pad=4)
        scaled = resize_max(raw_item, 512)
        save_asset(
            scaled, f"icons/{iid}.png", entries,
            asset_id=iid, gate=2, category="icons",
            source_psd=f"VUKHI.psd [{idx:02d}]",
            notes=desc,
        )

    item_crown = composite_layer_indices("ui ux 1.psd", [82], trim=True, pad=3)
    save_asset(
        item_crown, "icons/item_flame_crown.png", entries,
        asset_id="item_flame_crown", gate=2, category="icons",
        source_psd="ui ux 1.psd [82:1]",
        notes="Golden-jade flame crown headpiece icon",
    )

    icon_lock = composite_layer_indices("ui ux 1.psd", [76], trim=True, pad=3)
    save_asset(
        icon_lock, "icons/icon_padlock.png", entries,
        asset_id="icon_padlock", gate=2, category="icons",
        source_psd="ui ux 1.psd [76:o-khoa]",
        notes="Clean transparent lock glyph for locked slots/heroes",
    )

    icon_branch = composite_layer_indices("ui ux 1.psd", [48], trim=True, pad=3)
    save_asset(
        icon_branch, "icons/icon_skill_branch.png", entries,
        asset_id="icon_skill_branch", gate=2, category="icons",
        source_psd="ui ux 1.psd [48:icon-19_r4_c2]",
        notes="Diamond emblem for Skill Branch shortcut",
    )

    icon_bag = composite_layer_indices("ui ux 1.psd", [51], trim=True, pad=3)
    save_asset(
        icon_bag, "icons/icon_pouch_placeholder.png", entries,
        asset_id="icon_pouch_placeholder", gate=2, category="icons",
        source_psd="ui ux 1.psd [51:icon-17_r3_c5]",
        notes="Empty pouch placeholder glyph for unequipped slot",
    )

    # --- 5 PURE SKILL GLYPHS (ui ux 4.psd) ---
    skill_glyphs = [
        (32, "icon_skill_arrow", "Skill glyph — Piercing Kunai / Arrow"),
        (93, "icon_skill_lightning", "Skill glyph — Kiếm Hành Quyết (Lightning Strike)"),
        (95, "icon_skill_wave", "Skill glyph — Crescent Tide Wave"),
        (96, "icon_skill_vortex", "Skill glyph — Triple-Blade Vortex"),
        (97, "icon_skill_dice", "Skill glyph — Fate Dice"),
    ]
    for idx, sid, desc in skill_glyphs:
        g_img = composite_layer_indices("ui ux 4.psd", [idx], trim=True, pad=3)
        save_asset(
            g_img, f"icons/{sid}.png", entries,
            asset_id=sid, gate=2, category="icons",
            source_psd=f"ui ux 4.psd [{idx:02d}]",
            notes=desc,
        )

    # --- CHARACTER CREATOR ICONS (ui ux 2.psd) ---
    creator_icons = [
        (84, "icon_creator_preset", "Creator tab — Preset silhouette"),
        (83, "icon_creator_hair", "Creator tab — Hair"),
        (81, "icon_creator_face", "Creator tab — Face profile"),
        (85, "icon_creator_body", "Creator tab — Body"),
        (86, "icon_creator_voice", "Creator tab — Voice"),
        (92, "icon_creator_brow", "Creator sub-tab — Eyebrow"),
        (82, "icon_creator_eye", "Creator sub-tab — Eye"),
        (93, "icon_creator_nose", "Creator sub-tab — Nose"),
        (94, "icon_creator_lips", "Creator sub-tab — Lips"),
        (69, "icon_creator_eyedropper", "Creator color picker eyedropper"),
        (58, "icon_creator_reset", "Creator reset camera/model icon"),
        (59, "icon_creator_lockview", "Creator lock-gaze eye icon"),
    ]
    for idx, cid, desc in creator_icons:
        c_img = composite_layer_indices("ui ux 2.psd", [idx], trim=True, pad=3)
        save_asset(
            c_img, f"icons/{cid}.png", entries,
            asset_id=cid, gate=2, category="icons",
            source_psd=f"ui ux 2.psd [{idx:03d}]",
            notes=desc,
        )

    # --- 3 FACTION CRESTS & 3D VICTORY/DEFEAT TYPOGRAPHY (assets/branding/) ---
    vic_txt_raw = Image.open(PSD_DIR / "thangthua" / "1" / "chien-thang-texture-huy-hieu.png").convert("RGBA")
    vic_txt, _ = trim_alpha(vic_txt_raw, pad=6, alpha_thresh=4)
    save_asset(
        resize_max(vic_txt, 1400), "branding/title_victory_3d.png", entries,
        asset_id="title_victory_3d", gate=2, category="branding",
        source_psd="thangthua/1/chien-thang-texture-huy-hieu.png",
        notes="3D metallic gold 'CHIẾN THẮNG' display typography",
    )

    def_txt_raw = Image.open(PSD_DIR / "thangthua" / "1" / "that-bai-texture-huy-hieu.png").convert("RGBA")
    def_txt, _ = trim_alpha(def_txt_raw, pad=6, alpha_thresh=4)
    save_asset(
        resize_max(def_txt, 1400), "branding/title_defeat_3d.png", entries,
        asset_id="title_defeat_3d", gate=2, category="branding",
        source_psd="thangthua/1/that-bai-texture-huy-hieu.png",
        notes="3D frosted steel 'THẤT BẠI' display typography",
    )

    flourish = composite_layer_indices("ui ux 7.psd", [4], trim=True, pad=4)
    save_asset(
        flourish, "branding/banner_result_flourish.png", entries,
        asset_id="banner_result_flourish", gate=2, category="branding",
        source_psd="ui ux 7.psd [04]",
        notes="Ornamental filigree flourish divider under Victory/Defeat title",
    )

    crest_specs = [
        ("crest_dragon_victory", "ui ux 7.psd", [15, 16], None, 12, "Faction 1 (Vô Danh Cựu Cung) — Golden-Crimson Dragon Victory Crest"),
        ("crest_dragon_defeat", "ui ux 8.psd", [18, 19, 20, 21, 22], None, 12, "Faction 1 (Vô Danh Cựu Cung) — Frosted Silver Dragon Defeat Crest"),
        ("crest_deer_victory", "ui ux 9.psd", [20, 21, 22, 23, 24], None, 12, "Faction 2 (Vực Vô Diện) — Golden-Teal Spirit Deer Victory Crest"),
        ("crest_deer_defeat", "ui ux 10.psd", [21, 22], None, 12, "Faction 2 (Vực Vô Diện) — Silver-Ice Spirit Deer Defeat Crest"),
        ("crest_spider_victory", "ui ux 11.psd", [17, 18], (610, 80, 1950, 850), 20, "Faction 3 (Tàng Ty Viện) — Violet-Gold Arachnid Victory Crest"),
        ("crest_spider_defeat", "ui ux 12.psd", [19, 20, 21], None, 16, "Faction 3 (Tàng Ty Viện) — Dark-Ember Arachnid Defeat Crest"),
    ]
    for cid, pname, lidxs, cbox, a_th, desc in crest_specs:
        c_img = composite_layer_indices(pname, lidxs, crop_box=cbox, trim=True, pad=6, alpha_thresh=a_th)
        save_asset(
            resize_max(c_img, 1200), f"branding/{cid}.png", entries,
            asset_id=cid, gate=2, category="branding",
            source_psd=f"{pname} {lidxs}",
            notes=desc,
        )


def composite_full_canvas_bg(psd_name: str, indices: Iterable[int], target_size: tuple[int, int] = (1920, 1080)) -> Image.Image:
    """Composite a clean full-frame 16:9 background (2560x1440 -> 1920x1080) with zero UI layers."""
    psd = load_psd(psd_name)
    img = composite_layer_indices(
        psd_name,
        indices,
        crop_box=(0, 0, psd.width, psd.height),
        trim=False,
    )
    # Flatten onto warm cream/dark opaque backdrop so backgrounds have alpha=255
    bg = Image.new("RGBA", img.size, (20, 16, 14, 255))
    bg.alpha_composite(img)
    rgb = bg.convert("RGB")
    if rgb.size != target_size:
        rgb = rgb.resize(target_size, Image.Resampling.LANCZOS)
    return rgb


def extract_gate_3(entries: list[AssetEntry]) -> None:
    print("[Gate 3] Extracting Transparent Characters, 4 Hero Avatars, Eye Swatches, Map Cards & Clean Backgrounds...")

    # --- 4 TRANSPARENT CHARACTER RENDERS & BACK HALO ---
    char_akihiro = composite_layer_indices("ui ux 1.psd", [83], trim=True, pad=6)
    save_asset(
        resize_max(char_akihiro, 1300), "characters_maps/char_akihiro_full.png", entries,
        asset_id="char_akihiro_full", gate=3, category="characters",
        source_psd="ui ux 1.psd [83:NV1_FRONT_4K]",
        notes="Akihiro (Nihon no Ryu) transparent full-body 3D render",
    )

    char_akihiro_halo = composite_layer_indices("ui ux 1.psd", [18], trim=True, pad=4)
    save_asset(
        char_akihiro_halo, "characters_maps/char_dragon_halo_emblem.png", entries,
        asset_id="char_dragon_halo_emblem", gate=3, category="characters",
        source_psd="ui ux 1.psd [18:Layer 14]",
        notes="Golden circular dragon crest halo behind Akihiro on Character Sheet",
    )

    char_nv2 = composite_layer_indices("ui ux 2.psd", [7, 8], trim=True, pad=6)
    save_asset(
        resize_max(char_nv2, 1300), "characters_maps/char_nv2_portrait.png", entries,
        asset_id="char_nv2_portrait", gate=3, category="characters",
        source_psd="ui ux 2.psd [07,08:NV2_PORTRAIT_FRONT_2K]",
        notes="Ayame / Bird Maiden front portrait bust for Character Creator & Sheet",
    )

    char_yukina = composite_layer_indices("ui ux 6.psd", [6], trim=True, pad=6)
    save_asset(
        resize_max(char_yukina, 1300), "characters_maps/char_yukina_bust.png", entries,
        asset_id="char_yukina_bust", gate=3, category="characters",
        source_psd="ui ux 6.psd [06:NV3_GocHienTai]",
        notes="Yukina (Spirit Deer Guardian) transparent 3D render for Dialogue & Sheet",
    )

    char_spider = composite_layer_indices("ui ux 15.psd", [8], trim=True, pad=6)
    save_asset(
        resize_max(char_spider, 1400), "characters_maps/char_spider_queen.png", entries,
        asset_id="char_spider_queen", gate=3, category="characters",
        source_psd="ui ux 15.psd [08:123]",
        notes="Jorogumo / Spider Queen transparent 3D render for Title Screen & Hero Sheet",
    )

    # --- 4 HERO DIAMOND AVATARS + LOCKED SLOT (ui ux 1.psd) ---
    avatar_specs = [
        ("avatar_hero_akihiro", [54, 55, 56], (40, 140, 420, 520), "Akihiro — Gold glowing diamond hero avatar"),
        ("avatar_hero_nv2", [57, 58, 60], (210, 355, 495, 640), "Ayame (NV2) — Bright diamond hero avatar (un-dimmed)"),
        ("avatar_hero_yukina", [61, 62, 68], (84, 480, 370, 765), "Yukina (NV3) — Bright diamond hero avatar (un-dimmed)"),
        ("avatar_hero_spider", [63, 64, 66], (210, 608, 495, 895), "Kumo / Spider Queen — Bright diamond hero avatar (un-dimmed)"),
        ("avatar_hero_locked", [69, 70, 76], (84, 735, 370, 1020), "Locked hero diamond slot with padlock"),
    ]
    for aid, lidxs, cbox, desc in avatar_specs:
        av_img = composite_layer_indices("ui ux 1.psd", lidxs, crop_box=cbox, trim=True, pad=4)
        save_asset(
            av_img, f"characters_maps/{aid}.png", entries,
            asset_id=aid, gate=3, category="characters",
            source_psd=f"ui ux 1.psd {lidxs}",
            notes=desc,
        )

    # --- CHARACTER CREATOR EYE STYLE THUMBNAILS (ui ux 2.psd) ---
    eye_specs = [
        ("creator_eye_style_1", [99], "Eye preset 1 — Violet mystical iris"),
        ("creator_eye_style_2", [101], "Eye preset 2 — Emerald jade iris"),
        ("creator_eye_style_3", [103], "Eye preset 3 — Azure spirit iris"),
        ("creator_eye_style_4", [102], "Eye preset 4 — Golden amber iris"),
    ]
    for eid, lidxs, desc in eye_specs:
        e_img = composite_layer_indices("ui ux 2.psd", lidxs, trim=True, pad=2)
        save_asset(
            e_img, f"characters_maps/{eid}.png", entries,
            asset_id=eid, gate=3, category="characters",
            source_psd=f"ui ux 2.psd {lidxs}",
            notes=desc,
        )

    # --- 3 MAP SELECT CARDS & ORNATE VERTICAL CARD FRAME (ui ux 16.psd) ---
    map_frame = composite_layer_indices("ui ux 16.psd", [27], trim=True, pad=4)
    save_asset(
        map_frame, "characters_maps/map_card_frame_ornate.png", entries,
        asset_id="map_card_frame_ornate", gate=3, category="maps_bgs",
        source_psd="ui ux 16.psd [27:024_GIUA_Cot_phai]",
        notes="Ornate carved gold/wood vertical map card border frame",
        nine_slice={"top": 64, "right": 56, "bottom": 76, "left": 56},
    )

    map_card_center = composite_layer_indices(
        "ui ux 16.psd", [25, 26, 27, 28],
        crop_box=(860, 100, 1700, 1210), trim=True, pad=6,
    )
    save_asset(
        resize_max(map_card_center, 960), "characters_maps/map_card_vo_danh_cuu_cung.png", entries,
        asset_id="map_card_vo_danh_cuu_cung", gate=3, category="maps_bgs",
        source_psd="ui ux 16.psd [25..28]",
        notes="Map card — Vô Danh Cựu Cung (Dragon crest + pagoda, clean no text)",
    )

    map_card_left = composite_layer_indices(
        "ui ux 16.psd", [33, 34, 40],
        crop_box=(240, 175, 920, 1130), trim=True, pad=6,
    )
    save_asset(
        resize_max(map_card_left, 960), "characters_maps/map_card_vuc_vo_dien.png", entries,
        asset_id="map_card_vuc_vo_dien", gate=3, category="maps_bgs",
        source_psd="ui ux 16.psd [33,34,40]",
        notes="Map card — Vực Vô Diện (Deer crest + mountain shrine, clean no text)",
    )

    map_card_right = composite_layer_indices(
        "ui ux 16.psd", [36, 38, 41],
        crop_box=(1660, 175, 2320, 1130), trim=True, pad=6,
    )
    save_asset(
        resize_max(map_card_right, 960), "characters_maps/map_card_tang_ty_vien.png", entries,
        asset_id="map_card_tang_ty_vien", gate=3, category="maps_bgs",
        source_psd="ui ux 16.psd [36,38,41]",
        notes="Map card — Tàng Ty Viện (Spider crest + crimson citadel, clean no text)",
    )

    settings_preview = composite_layer_indices("ui ux 17.psd", [12], trim=True, pad=4)
    save_asset(
        settings_preview, "characters_maps/settings_graphics_preview.png", entries,
        asset_id="settings_graphics_preview", gate=3, category="maps_bgs",
        source_psd="ui ux 17.psd [12:HighresScreenshot00001]",
        notes="Ink-splash shrine preview artwork for Settings Graphics info panel",
    )

    # --- CLEAN 16:9 BACKGROUNDS (1920x1080, ZERO BAKED UI) ---
    bg_specs = [
        ("bg_washi_character", "ui ux 1.psd", [0, 3, 4, 11, 12, 13, 14, 15, 16, 17, 71, 74], "Clean cream washi + watercolor scroll BG for Character Sheet"),
        ("bg_washi_clean", "ui ux 17.psd", [0], "Clean warm parchment washi BG for Settings & Skill Tree"),
        ("bg_washi_enhance", "ui ux 3.psd", [0, 1, 2, 54], "Clean golden orbit washi BG for Equipment Enhancement"),
        ("bg_creator_sanctuary", "ui ux 2.psd", [0, 1, 2, 5, 6], "Clean sunlit cream-gold forest sanctuary BG for Character Creator"),
        ("bg_title_citadel", "ui ux 15.psd", [0, 1, 2], "Clean 3D twilight citadel + warm brush BG for Main Menu"),
        ("bg_loading_valley", "ui ux 5.psd", [0, 1, 2], "Clean 3D jade mountain valley BG for Loading Screen"),
        ("bg_map_select_shrine", "ui ux 16.psd", [0, 1, 2, 3], "Clean 3D cherry-blossom cliff shrine BG for Map Select"),
        ("bg_combat_arena", "ui ux 13.psd", [0, 2, 4], "Clean 3D volcanic sanctuary arena BG for Combat HUD"),
    ]
    for bid, pname, lidxs, desc in bg_specs:
        bg_img = composite_full_canvas_bg(pname, lidxs, target_size=(1920, 1080))
        save_asset(
            bg_img, f"characters_maps/{bid}.png", entries,
            asset_id=bid, gate=3, category="maps_bgs",
            source_psd=f"{pname} {lidxs}",
            notes=desc,
        )

    # World map 3 floating islands from maptong.png
    wm_raw = Image.open(RENDER_DIR / "maptong.png").convert("RGB")
    # Center-crop to 16:9 then resize to 1920x1080
    tw, th = wm_raw.size
    target_ratio = 16.0 / 9.0
    if tw / th > target_ratio:
        new_w = int(th * target_ratio)
        x0 = (tw - new_w) // 2
        wm_crop = wm_raw.crop((x0, 0, x0 + new_w, th))
    else:
        new_h = int(tw / target_ratio)
        y0 = (th - new_h) // 2
        wm_crop = wm_raw.crop((0, y0, tw, y0 + new_h))
    wm_1080 = wm_crop.resize((1920, 1080), Image.Resampling.LANCZOS)
    save_asset(
        wm_1080, "characters_maps/bg_world_map_islands.png", entries,
        asset_id="bg_world_map_islands", gate=3, category="maps_bgs",
        source_psd="RENDER UIUX/maptong.png",
        notes="Clean 16:9 World Map (3 floating realm islands, zero HUD)",
    )


def build_contact_sheet(
    entries: list[AssetEntry],
    gate: int,
    title: str,
    out_name: str,
    categories: Optional[set[str]] = None,
) -> Path:
    """Render a crisp high-res contact sheet PNG with checkerboard tiles, dimensions & 9-slice badges."""
    REVIEW_DIR.mkdir(parents=True, exist_ok=True)
    gate_entries = [
        e for e in entries
        if e.gate == gate and (categories is None or e.category in categories)
    ]

    cols = 4
    cell_w = 520
    cell_h = 300
    pad = 24
    header_h = 96
    rows = max(1, math.ceil(len(gate_entries) / cols))

    sheet_w = cols * cell_w + (cols + 1) * pad
    sheet_h = header_h + rows * cell_h + (rows + 1) * pad
    sheet = Image.new("RGBA", (sheet_w, sheet_h), (24, 19, 16, 255))
    draw = ImageDraw.Draw(sheet)

    f_title = _load_font(34)
    f_sub = _load_font(18)
    f_label = _load_font(17)
    f_meta = _load_font(14)

    draw.rectangle([0, 0, sheet_w, header_h], fill=(42, 27, 18, 255))
    draw.line([(0, header_h - 2), (sheet_w, header_h - 2)], fill=(212, 174, 102, 255), width=2)
    draw.text((pad, 18), f"KAITORA UI KIT — {title}", fill=(245, 217, 147, 255), font=f_title)
    draw.text(
        (pad, 62),
        f"{len(gate_entries)} primary assets (plus interactive 4-state variants) | Checkerboard = transparent RGBA",
        fill=(217, 198, 163, 255),
        font=f_sub,
    )

    for idx, entry in enumerate(gate_entries):
        r = idx // cols
        c = idx % cols
        x0 = pad + c * (cell_w + pad)
        y0 = header_h + pad + r * (cell_h + pad)

        # Card frame
        draw.rectangle([x0, y0, x0 + cell_w, y0 + cell_h], fill=(34, 28, 24, 255), outline=(120, 92, 54, 255), width=2)

        # Preview area
        prev_h = cell_h - 68
        checker = _draw_checkerboard((cell_w - 16, prev_h - 12), tile=14)
        img = Image.open(KIT_DIR / entry.rel_path).convert("RGBA")

        max_w = checker.width - 24
        max_h = checker.height - 20
        scale = min(max_w / max(1, img.width), max_h / max(1, img.height), 1.0)
        nw = max(1, int(img.width * scale))
        nh = max(1, int(img.height * scale))
        thumb = img.resize((nw, nh), Image.Resampling.LANCZOS)
        px = (checker.width - nw) // 2
        py = (checker.height - nh) // 2
        checker.alpha_composite(thumb, (px, py))

        # Subtle 9-slice dashed markers if defined
        if entry.nine_slice:
            cd = ImageDraw.Draw(checker)
            ns = entry.nine_slice
            lx = px + int(ns["left"] * scale)
            rx = px + nw - int(ns["right"] * scale)
            ty = py + int(ns["top"] * scale)
            by = py + nh - int(ns["bottom"] * scale)
            line_col = (72, 232, 214, 150)
            if rx > lx:
                cd.line([(lx, py), (lx, py + nh)], fill=line_col, width=1)
                cd.line([(rx, py), (rx, py + nh)], fill=line_col, width=1)
            if by > ty:
                cd.line([(px, ty), (px + nw, ty)], fill=line_col, width=1)
                cd.line([(px, by), (px + nw, by)], fill=line_col, width=1)

        sheet.alpha_composite(checker, (x0 + 8, y0 + 8))

        # Footer text
        fy = y0 + prev_h + 6
        draw.text((x0 + 12, fy), entry.id, fill=(251, 243, 224, 255), font=f_label)
        badges = [f"{entry.width}x{entry.height}"]
        if entry.nine_slice:
            badges.append("9-SLICE")
        if entry.states:
            badges.append("4-STATES")
        draw.text((x0 + 12, fy + 24), " · ".join(badges) + f" | {entry.category}", fill=(212, 174, 102, 255), font=f_meta)

    out_path = REVIEW_DIR / out_name
    sheet.save(out_path, optimize=True)
    return out_path


def build_button_states_sheet(entries: list[AssetEntry], gate: int, out_name: str) -> Path:
    """Dedicated side-by-side sheet for all 4-state buttons so Operator can verify Hover/Pressed/Disabled."""
    REVIEW_DIR.mkdir(parents=True, exist_ok=True)
    stateful = [e for e in entries if e.gate == gate and e.states]
    cols = 4
    col_names = ["NORMAL", "HOVER", "PRESSED", "DISABLED"]
    cell_w = 430
    cell_h = 175
    pad = 18
    header_h = 92
    rows = max(1, len(stateful))

    sheet_w = cols * cell_w + (cols + 1) * pad
    sheet_h = header_h + rows * cell_h + (rows + 1) * pad
    sheet = Image.new("RGBA", (sheet_w, sheet_h), (24, 19, 16, 255))
    draw = ImageDraw.Draw(sheet)

    f_title = _load_font(30)
    f_col = _load_font(18)
    f_meta = _load_font(15)

    draw.rectangle([0, 0, sheet_w, header_h], fill=(42, 27, 18, 255))
    draw.line([(0, header_h - 2), (sheet_w, header_h - 2)], fill=(212, 174, 102, 255), width=2)
    draw.text((pad, 14), f"KAITORA UI KIT — GATE {gate} BUTTON STATES MATRIX", fill=(245, 217, 147, 255), font=f_title)
    for ci, cname in enumerate(col_names):
        cx = pad + ci * (cell_w + pad) + 12
        draw.text((cx, 58), cname, fill=(217, 198, 163, 255), font=f_col)

    for ri, entry in enumerate(stateful):
        y0 = header_h + pad + ri * (cell_h + pad)
        for ci, st_key in enumerate(("normal", "hover", "pressed", "disabled")):
            x0 = pad + ci * (cell_w + pad)
            draw.rectangle([x0, y0, x0 + cell_w, y0 + cell_h], fill=(34, 28, 24, 255), outline=(110, 84, 52, 255), width=2)
            checker = _draw_checkerboard((cell_w - 14, cell_h - 42), tile=14)
            img = Image.open(KIT_DIR / entry.states[st_key]).convert("RGBA")
            scale = min((checker.width - 24) / max(1, img.width), (checker.height - 16) / max(1, img.height), 1.0)
            nw, nh = max(1, int(img.width * scale)), max(1, int(img.height * scale))
            thumb = img.resize((nw, nh), Image.Resampling.LANCZOS)
            checker.alpha_composite(thumb, ((checker.width - nw) // 2, (checker.height - nh) // 2))
            sheet.alpha_composite(checker, (x0 + 7, y0 + 7))
            draw.text((x0 + 12, y0 + cell_h - 28), f"{entry.id} [{st_key}]", fill=(235, 220, 192, 255), font=f_meta)

    out_path = REVIEW_DIR / out_name
    sheet.save(out_path, optimize=True)
    return out_path


def build_review_gallery_html(entries: list[AssetEntry], tokens: dict) -> Path:
    """Build interactive self-contained HTML asset reviewer with bg toggle, 9-slice guides & live button state test."""
    REVIEW_DIR.mkdir(parents=True, exist_ok=True)
    manifest_json = json.dumps([asdict(e) for e in entries], ensure_ascii=False)
    tokens_json = json.dumps(tokens, ensure_ascii=False)

    html = f"""<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>KAITORA UI Kit — Asset Review Gallery</title>
<style>
  :root {{
    --bg: #181310;
    --panel: #271d17;
    --border: #7a5c37;
    --gold: #f5d993;
    --text: #fbf3e0;
    --muted: #cbb99a;
  }}
  * {{ box-sizing: border-box; }}
  body {{
    margin: 0; background: var(--bg); color: var(--text);
    font-family: 'Segoe UI', system-ui, sans-serif;
  }}
  header {{
    position: sticky; top: 0; z-index: 20;
    background: #2b1b12; border-bottom: 2px solid #d4ae66;
    padding: 16px 24px; display: flex; flex-wrap: wrap; align-items: center; gap: 16px; justify-content: space-between;
  }}
  header h1 {{ margin: 0; font-size: 20px; color: var(--gold); letter-spacing: 1px; }}
  .controls {{ display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }}
  button.ctrl {{
    background: #3d281c; color: var(--text); border: 1px solid var(--border);
    padding: 7px 12px; border-radius: 4px; cursor: pointer; font-size: 13px;
  }}
  button.ctrl.active {{ background: #b85c28; border-color: var(--gold); color: #fff; }}
  main {{ padding: 24px; max-width: 1700px; margin: 0 auto; }}
  .tokens-bar {{
    display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 24px;
    padding: 14px; background: var(--panel); border: 1px solid var(--border); border-radius: 6px;
  }}
  .swatch {{ display: flex; align-items: center; gap: 8px; font-size: 12px; background: #1e1612; padding: 5px 9px; border-radius: 4px; border: 1px solid #4d3926; }}
  .swatch i {{ width: 18px; height: 18px; border-radius: 3px; border: 1px solid rgba(255,255,255,.3); display: inline-block; }}
  .grid {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 18px; }}
  .card {{
    background: var(--panel); border: 1px solid var(--border); border-radius: 6px; overflow: hidden;
    display: flex; flex-direction: column;
  }}
  .stage {{
    position: relative; height: 220px; display: flex; align-items: center; justify-content: center;
    padding: 16px; overflow: hidden;
  }}
  .bg-checker .stage {{
    background-image: linear-gradient(45deg, #2d2722 25%, transparent 25%),
      linear-gradient(-45deg, #2d2722 25%, transparent 25%),
      linear-gradient(45deg, transparent 75%, #2d2722 75%),
      linear-gradient(-45deg, transparent 75%, #2d2722 75%);
    background-size: 20px 20px;
    background-position: 0 0, 0 10px, 10px -10px, -10px 0;
    background-color: #211c18;
  }}
  .bg-washi .stage {{ background: #f2e5c9; }}
  .bg-dark .stage {{ background: #0d0a09; }}
  .img-wrap {{ position: relative; display: inline-flex; max-width: 100%; max-height: 100%; }}
  .img-wrap img {{ max-width: 100%; max-height: 188px; object-fit: contain; display: block; user-select: none; }}
  .ns-overlay {{ position: absolute; inset: 0; pointer-events: none; display: none; }}
  .show-ns .ns-overlay {{ display: block; }}
  .ns-line {{ position: absolute; background: rgba(72, 232, 214, 0.85); }}
  .ns-v {{ top: 0; bottom: 0; width: 1px; }}
  .ns-h {{ left: 0; right: 0; height: 1px; }}
  .meta {{ padding: 12px 14px; border-top: 1px solid #493524; font-size: 13px; }}
  .meta-top {{ display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 4px; }}
  .meta-title {{ font-weight: 700; color: var(--gold); word-break: break-all; }}
  .badge {{ font-size: 11px; padding: 2px 6px; border-radius: 3px; background: #3f2b1c; border: 1px solid #8a693e; color: #f3d388; }}
  .meta-sub {{ color: var(--muted); font-size: 12px; line-height: 1.4; }}
  .state-pills {{ display: flex; gap: 6px; margin-top: 8px; }}
  .state-pills button {{
    font-size: 11px; padding: 3px 8px; background: #1e1612; color: var(--muted);
    border: 1px solid #5a4229; border-radius: 3px; cursor: pointer;
  }}
  .state-pills button.active {{ background: #b85c28; color: #fff; border-color: var(--gold); }}
</style>
</head>
<body class="bg-checker show-ns">
<header>
  <h1>KAITORA UI KIT — ASSET REVIEW GALLERY</h1>
  <div class="controls">
    <button class="ctrl active" onclick="setBg('bg-checker', this)">Checkerboard</button>
    <button class="ctrl" onclick="setBg('bg-washi', this)">Washi Cream</button>
    <button class="ctrl" onclick="setBg('bg-dark', this)">Dark Combat</button>
    <button class="ctrl active" id="nsBtn" onclick="toggleNs(this)">9-Slice Guides</button>
    <select class="ctrl" id="catFilter" onchange="render()"></select>
  </div>
</header>
<main>
  <div class="tokens-bar" id="tokensBar"></div>
  <div class="grid" id="grid"></div>
</main>
<script>
const ASSETS = {manifest_json};
const TOKENS = {tokens_json};

function setBg(cls, btn) {{
  document.body.classList.remove('bg-checker', 'bg-washi', 'bg-dark');
  document.body.classList.add(cls);
  document.querySelectorAll('header .ctrl').forEach(b => {{
    if (b.id !== 'nsBtn') b.classList.remove('active');
  }});
  btn.classList.add('active');
}}
function toggleNs(btn) {{
  document.body.classList.toggle('show-ns');
  btn.classList.toggle('active');
}}

function initTokens() {{
  const bar = document.getElementById('tokensBar');
  const flat = [];
  for (const [grp, obj] of Object.entries(TOKENS.colors)) {{
    for (const [k, v] of Object.entries(obj)) {{
      if (typeof v === 'string' && (v.startsWith('#') || v.startsWith('rgba'))) flat.push([`${{grp}}.${{k}}`, v]);
    }}
  }}
  bar.innerHTML = flat.map(([n, c]) => `<span class="swatch"><i style="background:${{c}}"></i>${{n}} <code>${{c}}</code></span>`).join('');

  const cats = ['ALL', ...new Set(ASSETS.map(a => a.category))];
  document.getElementById('catFilter').innerHTML = cats.map(c => `<option value="${{c}}">Category: ${{c}}</option>`).join('');
}}

function render() {{
  const cat = document.getElementById('catFilter').value;
  const list = cat === 'ALL' ? ASSETS : ASSETS.filter(a => a.category === cat);
  const grid = document.getElementById('grid');
  grid.innerHTML = list.map((a, idx) => {{
    const nsHtml = a.nine_slice ? `
      <div class="ns-overlay">
        <div class="ns-line ns-v" style="left:${{(a.nine_slice.left / a.width * 100).toFixed(2)}}%"></div>
        <div class="ns-line ns-v" style="right:${{(a.nine_slice.right / a.width * 100).toFixed(2)}}%"></div>
        <div class="ns-line ns-h" style="top:${{(a.nine_slice.top / a.height * 100).toFixed(2)}}%"></div>
        <div class="ns-line ns-h" style="bottom:${{(a.nine_slice.bottom / a.height * 100).toFixed(2)}}%"></div>
      </div>` : '';
    const stHtml = a.states ? `
      <div class="state-pills">
        ${{['normal','hover','pressed','disabled'].map(s => `<button class="${{s==='normal'?'active':''}}" onclick="swapState(this,'img-${{idx}}','../${{a.states[s]}}')">${{s}}</button>`).join('')}}
      </div>` : '';
    const liveHandlers = a.states ? `
      onmouseenter="this.src='../${{a.states.hover}}'"
      onmouseleave="this.src='../${{a.states.normal}}'"
      onmousedown="this.src='../${{a.states.pressed}}'"
      onmouseup="this.src='../${{a.states.hover}}'"` : '';
    return `
      <div class="card">
        <div class="stage">
          <div class="img-wrap">
            <img id="img-${{idx}}" src="../${{a.rel_path}}" alt="${{a.id}}" ${{liveHandlers}} />
            ${{nsHtml}}
          </div>
        </div>
        <div class="meta">
          <div class="meta-top">
            <span class="meta-title">${{a.id}}</span>
            <span class="badge">G${{a.gate}} · ${{a.width}}×${{a.height}}</span>
          </div>
          <div class="meta-sub">${{a.notes}}<br/><code>${{a.source_psd}}</code></div>
          ${{stHtml}}
        </div>
      </div>`;
  }}).join('');
}}

function swapState(btn, imgId, src) {{
  document.getElementById(imgId).src = src;
  btn.parentElement.querySelectorAll('button').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}}

initTokens();
render();
</script>
</body>
</html>
"""
    out_path = REVIEW_DIR / "review-gallery.html"
    out_path.write_text(html, encoding="utf-8")
    return out_path


def load_existing_manifest() -> list[AssetEntry]:
    mpath = KIT_DIR / "manifest.json"
    if not mpath.exists():
        return []
    data = json.loads(mpath.read_text(encoding="utf-8"))
    return [AssetEntry(**item) for item in data.get("assets", [])]


def save_manifest(entries: list[AssetEntry]) -> Path:
    KIT_DIR.mkdir(parents=True, exist_ok=True)
    mpath = KIT_DIR / "manifest.json"
    payload = {
        "project": "KAITORA",
        "version": "1.0.0",
        "totalAssets": len(entries),
        "assets": [asdict(e) for e in entries],
    }
    mpath.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    return mpath


def main() -> None:
    parser = argparse.ArgumentParser(description="KAITORA PSD Asset Extractor")
    parser.add_argument("--gate", type=str, choices=["1", "2", "3", "all"], required=True)
    args = parser.parse_args()

    tokens = write_design_tokens()
    gates_to_run = [1, 2, 3] if args.gate == "all" else [int(args.gate)]
    existing = [e for e in load_existing_manifest() if e.gate not in gates_to_run]
    entries: list[AssetEntry] = list(existing)

    if 1 in gates_to_run:
        extract_gate_1(entries)
        s1 = build_contact_sheet(entries, 1, "GATE 1: CORE UI, BUTTONS, FRAMES & LOADING", "gate1_core_ui.png")
        s2 = build_button_states_sheet(entries, 1, "gate1_button_states.png")
        print(f"Saved Gate 1 contact sheets:\n  {s1}\n  {s2}")

    if 2 in gates_to_run:
        extract_gate_2(entries)
        s2a = build_contact_sheet(
            entries, 2, "GATE 2A: COMBAT HUD, SKILL TREE & ENHANCE FRAMES",
            "gate2_hud_frames.png", categories={"hud"},
        )
        s2b = build_contact_sheet(
            entries, 2, "GATE 2B: WEAPONS, ITEMS, SKILL & CREATOR ICONS",
            "gate2_icons_weapons.png", categories={"icons"},
        )
        s2c = build_contact_sheet(
            entries, 2, "GATE 2C: 3 FACTION CRESTS & 3D VICTORY/DEFEAT TYPOGRAPHY",
            "gate2_crests_titles.png", categories={"branding"},
        )
        s2st = build_button_states_sheet(entries, 2, "gate2_hud_button_states.png")
        print(f"Saved Gate 2 contact sheets:\n  {s2a}\n  {s2b}\n  {s2c}\n  {s2st}")

    if 3 in gates_to_run:
        extract_gate_3(entries)
        s3a = build_contact_sheet(
            entries, 3, "GATE 3A: TRANSPARENT CHARACTERS, 4 HERO AVATARS & EYE PRESETS",
            "gate3_characters_avatars.png", categories={"characters"},
        )
        s3b = build_contact_sheet(
            entries, 3, "GATE 3B: MAP CARDS & CLEAN 16:9 BACKGROUNDS (ZERO UI)",
            "gate3_maps_backgrounds.png", categories={"maps_bgs"},
        )
        print(f"Saved Gate 3 contact sheets:\n  {s3a}\n  {s3b}")

    entries.sort(key=lambda e: (e.gate, e.category, e.id))
    mpath = save_manifest(entries)
    gpath = build_review_gallery_html(entries, tokens)
    print(f"Saved manifest ({len(entries)} entries): {mpath}")
    print(f"Saved interactive review gallery: {gpath}")


if __name__ == "__main__":
    main()
