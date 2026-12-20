"""Measuring a frame. Every rectangle is checked before it is used.

A rectangle that leaves the image must raise, not wrap: numpy's negative indices turn a units error
into a plausible reading of whatever happens to be at the other end of the frame, and a plausible
number is worse than no number.
"""

def check_rect(rect, w, h, name=""):
    x0, y0, x1, y1 = rect
    if x1 <= x0 or y1 <= y0:
        raise ValueError(f"{name}: rectangle {rect} has a non-positive extent in a {w}x{h} image")
    if x0 < 0 or y0 < 0 or x1 > w or y1 > h:
        raise ValueError(f"{name}: rectangle {rect} is outside the {w}x{h} image")
    return rect


def rect_mean(arr, rect, name=""):
    """Mean of every pixel in rect, where rect is (x0, y0, x1, y1) in pixel coordinates."""
    h, w = arr.shape[:2]
    x0, y0, x1, y1 = check_rect(rect, w, h, name)
    return float(arr[y0:y1, x0:x1].mean())


def row_band(arr, y0, y1, name=""):
    """Mean luminance of whole rows y0..y1 (exclusive of y1)."""
    h, w = arr.shape[:2]
    check_rect((0, y0, w, y1), w, h, name)
    return float(arr[y0:y1, :].mean())
