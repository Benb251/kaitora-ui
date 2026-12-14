"""Extract independently animated result artwork from KAITORA Photoshop layouts 7-12.
Run from the repository root with Pillow (WebP), psd-tools, numpy and OpenCV installed.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageChops, ImageDraw
from psd_tools import PSDImage
from psd_tools.constants import ChannelID

DEST = Path('kaitora-ui-kit/assets/results')
DEST.mkdir(exist_ok=True, parents=True)
SIZE = (2560, 1440)

def rgba(layer):
    # The four CMYK channels do not include the layer's transparency.
    image = layer.topil().convert('RGB')
    mask = layer.topil(channel=ChannelID.TRANSPARENCY_MASK)
    image.putalpha(mask if mask else 255)
    return image

def export(name, image, width, quality=90):
    image = image.resize((width, round(width * image.height / image.width)), Image.Resampling.LANCZOS)
    if image.mode == 'RGB':
        # Light plates are authored on black. Unpremultiply before screen blending
        # so isolated transform groups never obscure the arena behind them.
        r, g, b = image.split()
        alpha = ImageChops.lighter(ImageChops.lighter(r, g), b)
        image = Image.merge('RGBa', (r, g, b, alpha)).convert('RGBA')
    image.save(DEST / (name + '.webp'), quality=quality, method=5)

def silhouette(psd, indices, bounds):
    mask = Image.new('L', SIZE)
    for i in indices:
        layer = psd[i]
        channel = layer.topil(channel=ChannelID.TRANSPARENCY_MASK)
        mask.paste(255, layer.bbox, channel)
    # The PNG already contains translucent reflections against the actual scene.
    # A narrow feather around the contour preserves them without a second tint.
    a = np.asarray(mask.crop(bounds))
    return cv2.GaussianBlur(cv2.dilate(np.uint8(a > 15) * 255, np.ones((5, 5), np.uint8)), (5, 5), .9)


def separate(art, psd, indices, bounds):
    layer = art.crop(bounds)
    alpha = silhouette(psd, indices, bounds)
    layer.putalpha(Image.fromarray(alpha))
    return layer


def backdrop(art, psd, scene_index, masks):
    # Estimate the hidden scene from the registered source layer and nearby
    # unoccluded colors. Only these hidden regions need reconstruction on entry.
    base = Image.new('RGB', SIZE)
    layer = psd[scene_index]
    base.paste(layer.topil().convert('RGB'), layer.offset)
    covered = Image.new('L', SIZE)
    for bounds, piece in masks:
        covered.paste(255, bounds, piece.getchannel('A'))
    # Keep the original pixels up to the inside of the feathered contour.
    core = cv2.erode(np.asarray(covered), np.ones((9, 9), np.uint8))
    covered = Image.new('L', SIZE)
    # Clear the arrow and old HUD. The game draws these separately.
    pen = ImageDraw.Draw(covered)
    pen.rectangle((38,31,191,126), fill=255)
    pen.polygon([(30,165),(170,17),(903,17),(971,143),(320,148),(185,306)], fill=255)
    pen.rectangle((1604,51,2503,136), fill=255)
    hud = np.asarray(covered)
    hidden = np.maximum(core, hud)
    rgb = np.asarray(art).astype(np.float32)
    low = np.asarray(base).astype(np.float32) * .24
    hud_falloff = cv2.GaussianBlur(hud, (0, 0), 26)[:, :, None] / 255.
    low += (24 - low) * np.minimum(1, hud_falloff * 3)
    # Diffuse local illumination through the holes at 1/4 scale.
    small = (640, 360)
    down = lambda a: cv2.resize(a, small, interpolation=cv2.INTER_AREA)
    missing = down(hidden) > 0
    light = down(rgb - low)
    weight = np.float32(~missing)
    light[missing] = 0
    for radius in (6, 15, 35, 75):
        smooth = cv2.GaussianBlur(weight, (0, 0), radius)
        average = cv2.GaussianBlur(light, (0, 0), radius)
        fill = missing & (smooth > .08)
        light[fill] = average[fill] / smooth[fill, None]
        weight[fill] = 1
        missing[fill] = False
    reconstructed = low + cv2.resize(light, SIZE, interpolation=cv2.INTER_CUBIC)
    hud_blend = cv2.GaussianBlur(cv2.dilate(hud, np.ones((17, 17), np.uint8)), (0, 0), 5)
    mix = np.maximum(core, hud_blend)[:, :, None] / 255.
    return Image.fromarray(np.clip(rgb + (reconstructed - rgb) * mix, 0, 255).astype('uint8'))


def light(psd, index, gain=1.0):
    layer = psd[index]
    src = rgba(layer)
    image = Image.new('RGB', SIZE)
    image.paste(src, layer.offset, src)
    return image.point(lambda c: max(0, c - 10) * gain)

def combine(*images):
    result = images[0]
    for img in images[1:]:
        result = ImageChops.screen(result, img)
    return result

# Crest layers, lettering, luminous band, ornamental underline, atmosphere layers.
layouts = {
    7: ('dragon-victory', [15, 16], 14, 5, 4, [(7, .84), (12, .68), (9, .65)]),
    8: ('dragon-defeat', [18, 20], 14, 11, 16, [(6, .43), (8, .36), (13, .34), (15, .69)]),
    9: ('deer-victory', [20, 21, 23, 24], 15, 6, 5, [(8, .85), (13, .75), (10, .62)]),
    10: ('deer-defeat', [21], 16, 11, 18, [(6, .39), (7, .31), (13, .32), (17, .72), (15, .8)]),
    11: ('spider-victory', [17, 18], 13, 4, 3, [(6, .8), (11, .65), (8, .72)]),
    12: ('spider-defeat', [19], 14, 11, 16, [(6, .36), (7, .23), (13, .59), (15, .8)]),
}


def extract(index, spec):
    name, crest, title, band, line, aura = spec
    psd = PSDImage.open(f'ui ux/ui ux {index}.psd')
    merged = Image.open(f'ui ux/RENDER UIUX/ui ux {index}.png').convert('RGB')
    assert merged.size == SIZE == psd.size
    emblem = (512, 32, 2048, 864)
    lettering = (416, 660, 2144, 1236)
    seal = separate(merged, psd, crest, emblem)
    words = separate(merged, psd, [title], lettering)
    base = backdrop(merged, psd, 0 if index in (10, 11) else 1, [(emblem, seal), (lettering, words)])
    base.save(DEST / (name + '-scene.webp'), quality=93, method=5)
    export(name + '-crest', seal, 1536, 96)
    export(name + '-title', words, 1728, 96)
    export(name + '-aura', combine(*(light(psd, i, gain) for i, gain in aura)), 1280, 84)
    banner = light(psd, band, 1.18)
    layer = psd[line]
    trim = rgba(layer)
    banner.paste(trim, layer.offset, trim)
    export(name + '-band', banner.crop((0, 528, 2560, 1296)), 1920, 92)
    if index == 11:
        export('back', rgba(psd[16]), 111, 96)
        export('stardust', light(psd, 19, 1.1).crop((320, 64, 2240, 1152)), 1200)
        export('burst', light(psd, 9).convert('L').convert('RGB'), 960, 82)
        export('glint', light(psd, 20).crop((0, 576, 2560, 1344)), 1280, 88)
    if index == 12:
        export('mist', light(psd, 3), 1024, 82)
        export('fracture', combine(light(psd, 5), light(psd, 9, .55)), 1440, 86)


if __name__ == '__main__':
    for number, layout in layouts.items():
        extract(number, layout)
