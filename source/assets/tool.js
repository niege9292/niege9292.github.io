const tool = document.querySelector(".text-tool");
if (tool) {
  const input = document.getElementById("input");
  const output = document.getElementById("output");
  const status = document.getElementById("status");
  const copy = document.getElementById("copy");
  const collapse = document.getElementById("collapse");
  const update = () => {
    const trimmed = input.value.split(/\r\n?|\n/).map(line => line.trim()).join("\n").trim();
    output.value = collapse.checked ? trimmed.replace(/\n{3,}/g, "\n\n") : trimmed;
    copy.disabled = !output.value;
    status.textContent = output.value
      ? tool.dataset.count.replace("{n}", String(output.value.split("\n").length))
      : "";
  };
  input.addEventListener("input", update);
  collapse.addEventListener("change", update);
  document.getElementById("clear").addEventListener("click", () => {
    input.value = "";
    update();
    input.focus();
  });
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(output.value);
      status.textContent = tool.dataset.copied;
    } catch {
      output.focus();
      output.select();
      status.textContent = tool.dataset.selected;
    }
  });
  update();
}
