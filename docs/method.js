"use strict";
(() => {
  const options = document.querySelectorAll(".allocation-options button");
  const distance = document.getElementById("stop-distance");
  const result = document.getElementById("trade-example");
  const usd = new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", maximumFractionDigits: 0
  });
  function render() {
    const total = Number(document.querySelector('.allocation-options [aria-pressed="true"]').value);
    const active = total / 2;
    const budget = active * 0.01;
    const stop = Number(distance.value);
    const price = 100;
    const limit = Math.floor(active * 0.20 / price);
    const shares = Math.floor(Math.min(budget / stop, limit));
    document.querySelectorAll(".allocation-split dd").forEach(el => {
      el.textContent = usd.format(active);
    });
    result.textContent = usd.format(budget) + " risk budget · " + shares + " shares (" +
      usd.format(shares * price) + ")" + (budget / stop > limit ? " · Position cap reached" : "");
  }
  options.forEach(button => button.addEventListener("click", () => {
    options.forEach(el => el.setAttribute("aria-pressed", String(el === button)));
    render();
  }));
  distance.addEventListener("change", render);
  render();
})();
