for (const button of document.querySelectorAll("[data-copy-wechat]")) {
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copyWechat);
      button.textContent = button.dataset.copied;
    } catch {
      const select = window.getSelection();
      const value = button.parentElement.querySelector("strong");
      if (select && value) {
        const range = document.createRange();
        range.selectNodeContents(value);
        select.removeAllRanges();
        select.addRange(range);
      }
    }
  });
}
