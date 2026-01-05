import time
from dataclasses import dataclass
from typing import Tuple

import cv2
import mss
import numpy as np
import pyautogui


@dataclass
class ScreenRegion:
    """Screen coordinates for capturing gameplay."""

    top: int
    left: int
    width: int
    height: int

    @property
    def tuple(self) -> dict:
        return {"top": self.top, "left": self.left, "width": self.width, "height": self.height}


class GeometryDashBot:
    """A lightweight bot that reacts to obstacles in Geometry Dash.

    The bot samples a fixed region of the screen where obstacles normally appear.
    When edge density rises above a threshold, it triggers a jump.
    """

    def __init__(self, region: ScreenRegion, edge_threshold: float = 11.0, cooldown_ms: int = 180) -> None:
        self.region = region
        self.edge_threshold = edge_threshold
        self.cooldown_ms = cooldown_ms
        self._last_jump = 0.0
        self._capture = mss.mss()

    def _grab_frame(self) -> np.ndarray:
        """Capture the target screen region and return a grayscale image."""
        frame = np.array(self._capture.grab(self.region.tuple))
        grayscale = cv2.cvtColor(frame, cv2.COLOR_BGRA2GRAY)
        return grayscale

    def _edge_score(self, frame: np.ndarray) -> float:
        """Compute a simple edge density metric for the frame."""
        edges = cv2.Canny(frame, threshold1=100, threshold2=200)
        edge_pixels = np.count_nonzero(edges)
        total_pixels = edges.size
        return (edge_pixels / total_pixels) * 100

    def _ready_to_jump(self) -> bool:
        elapsed_ms = (time.time() - self._last_jump) * 1000
        return elapsed_ms >= self.cooldown_ms

    def _trigger_jump(self) -> None:
        self._last_jump = time.time()
        pyautogui.press("space")

    def process_frame(self) -> Tuple[float, bool]:
        """Process one frame and optionally trigger a jump.

        Returns a tuple of (edge_score, jumped) so callers can log activity.
        """
        frame = self._grab_frame()
        score = self._edge_score(frame)
        jumped = False
        if score >= self.edge_threshold and self._ready_to_jump():
            self._trigger_jump()
            jumped = True
        return score, jumped

    def run(self, fps: int = 30) -> None:
        """Run the bot loop at the given frame rate."""
        delay = 1.0 / fps
        print("Geometry Dash bot running. Press Ctrl+C to stop.")
        while True:
            score, jumped = self.process_frame()
            status = "jump" if jumped else "scan"
            print(f"[{status}] edge score={score:.2f}", end="\r", flush=True)
            time.sleep(delay)


def example_config() -> GeometryDashBot:
    """Create a bot configured for a 1280x720 window centered on screen.

    Adjust the region values to match your Geometry Dash window placement.
    """
    region = ScreenRegion(top=220, left=460, width=360, height=120)
    return GeometryDashBot(region=region, edge_threshold=12.0, cooldown_ms=150)


if __name__ == "__main__":
    bot = example_config()
    bot.run()
