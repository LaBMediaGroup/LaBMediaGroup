(() => {
  const thumbnail = document.querySelector('#film-list [data-film="gone"] img');
  if (!thumbnail) return;
  let nearby = false;
  const pin = document.querySelector(".gone-pin");
  const room = pin.querySelector(".room");
  const carry = document.createElement("div");
  carry.className = "cut-carried";
  carry.setAttribute("aria-hidden", "true");
  carry.hidden = true;
  room.after(carry);
  function release() {
    carry.hidden = true;
    pin.classList.remove("giving-frame");
    thumbnail.classList.remove("receiving-frame");
  }
  function approach() {
    if (!nearby || window.editionMotionOff() || document.querySelector("#viewer").open) {
      release();
      return;
    }
    const dest = thumbnail.getBoundingClientRect();
    const origin = room.getBoundingClientRect();
    const head = document.querySelector(".mast").offsetHeight;
    const distance = Math.max(0, head - origin.top);
    const landing = innerHeight * .64;
    const progress = Math.min(1, distance / Math.max(1, dest.top + distance - landing));
    if (progress > 0 && dest.top > landing && origin.bottom < innerHeight + 2) {
      const t = progress * progress * (3 - 2 * progress);
      const between = (a, b) => a + (b - a) * t;
      pin.classList.add("giving-frame");
      thumbnail.classList.add("receiving-frame");
      carry.hidden = false;
      const parent = pin.getBoundingClientRect();
      carry.style.transform = "translate3d(" + (between(origin.left, dest.left) - parent.left) + "px," +
        (between(origin.top, dest.top) - parent.top) + "px,0)";
      carry.style.width = between(origin.width, dest.width) + "px";
      carry.style.height = between(origin.height, dest.height) + "px";
      carry.style.backgroundPositionX = (60 - 10 * t) + "%";
    } else {
      release();
    }
  }
  new IntersectionObserver(([entry]) => {
    nearby = entry.isIntersecting;
    approach();
  }, { rootMargin: "100% 0px" }).observe(thumbnail);
  let approachRequest = 0;
  function requestApproach() {
    if (!nearby || approachRequest) return;
    approachRequest = requestAnimationFrame(() => { approachRequest = 0; approach(); });
  }
  addEventListener("scroll", requestApproach, { passive: true });
  addEventListener("resize", requestApproach);
  addEventListener("edition:media", () => {
    if (window.editionMotionOff() || document.querySelector("#viewer").open) release();
    else requestApproach();
  });
})();
