# 信号小方 · Signal Cube

[English](README.md)

**同样两道弧线，差了 22 分。一张图能说清吗？**

[并排看两帧](https://shizhen-yi.github.io/shizhen-yi/signal-cube/#SC2-eyJ2IjoxLCJwaW5zIjp7IkEiOnsiY2hhcmFjdGVyIjoicGlsb3QiLCJmcmFtZSI6MTgxLCJtaXJyb3IiOmZhbHNlfSwiQiI6eyJjaGFyYWN0ZXIiOiJwaWxvdCIsImZyYW1lIjo0NDAsIm1pcnJvciI6ZmFsc2V9fX0)*) · [下载离线版](https://github.com/shizhen-yi/signal-cube/releases/latest)

点 **保存对比图 PNG**。左图 77 分，右图 55 分，接收强度都是两道弧线。图标从青色变成黄色，底部直接列出质量分的变化。

[![主机模拟的第 181 帧和第 440 帧。质量分下降 22，两帧接收强度均为两道弧线。](docs/pair-zh.png)](https://shizhen-yi.github.io/shizhen-yi/signal-cube/#SC2-eyJ2IjoxLCJwaW5zIjp7IkEiOnsiY2hhcmFjdGVyIjoicGlsb3QiLCJmcmFtZSI6MTgxLCJtaXJyb3IiOmZhbHNlfSwiQiI6eyJjaGFyYWN0ZXIiOiJwaWxvdCIsImZyYW1lIjo0NDAsIm1pcnJvciI6ZmFsc2V9fX0)*)

## 给问题单附上可复现的画面

1. 切到 **都没有弧线**。第 361 帧仍在探测，第 634 帧的蓝色斜杠才表示离线。
2. 点 **保存对比图 PNG**，两张 240 × 240 画面原尺寸并排，附时间、帧号和分数。再点 **复制对比链接**，让对方可以逐帧查看前后变化。
3. 想自己选画面，可以锁定 A，换一帧或换角色，再锁定 B。点 **保存已锁定帧 PNG**，也可以下载含原始采样的 JSON。手机上可切到 **1:1 原尺寸** 检查示例。

信号来自主机模拟的固定序列。页面不读取当前网络状态。

<details>
<summary>复制这组对比码，在离线播放器里还原</summary>

下载[最新源码](https://github.com/shizhen-yi/signal-cube/archive/refs/heads/main.zip)并解压，双击 `index.html`，在 A/B 对照区粘贴下面的代码，点“还原”。浏览器需要支持 DecompressionStream。另有[单文件离线版](https://github.com/shizhen-yi/signal-cube/releases/latest)。

```text
SC2-eyJ2IjoxLCJwaW5zIjp7IkEiOnsiY2hhcmFjdGVyIjoicGlsb3QiLCJmcmFtZSI6MTgxLCJtaXJyb3IiOmZhbHNlfSwiQiI6eyJjaGFyYWN0ZXIiOiJwaWxvdCIsImZyYW1lIjo0NDAsIm1pcnJvciI6ZmFsc2V9fX0
```

</details>

## 试一试

1. **看对照**　先用画面下方的 **待机 / 信号 / 挥手** 快捷键跳到代表帧。同样两道弧线时，7.24 秒的质量分为 77，17.60 秒降至 55。切到无弧线，比较 14.44 秒的探测和 25.36 秒带蓝色斜杠的离线。点任意画面跳回对应帧。
2. **看动作**　切换火星小信使和像素胖橘，拖动时间轴，或选动作逐帧观察。支持单帧前进、后退、水平镜像和三档速度。
3. **复现**　点“复制复现码”，另一台电脑在同一版本的输入框中粘贴并点“定位”。例如 `SC1-cat-634-M` 是第 634 帧的镜像胖橘。末位 N 表示正常方向。复制内容只包含角色、帧号和方向。浏览器限制剪贴板时可手动复制框内的代码。
4. **留证据**　下载 PNG 和 JSON，核对时间、角色、模拟信号、镜头及帧流 SHA-256。也可在播放器地址末尾添加 `#character=pilot&frame=45&mirror=1` 直达指定帧。

## 数据来源

0.3.0 固件的主机渲染器输出 240 × 240 的 RGB565 小端帧，朝向与棱镜观察方向一致。每 40 毫秒采样，第一帧为 0.04 秒。小信使 1,600 帧共 64 秒，包含 16 个动作和待机。胖橘 800 帧共 32 秒。帧流每秒独立压缩，镜头数据来自同批轨迹记录。完全出画时 JSON 的投影宽度为 null。演示状态与分数每 32 秒循环。

模拟信号的主机回放不会探测 Wi-Fi、刷写固件或模拟棱镜反光。25 fps 是采样率，无法证明设备实际表现。固件配置目标为 esp32-c3-devkitm-1，分发包仅含回放与测试工具。真实联网、断开和恢复过程仍待实拍，可用 [真机核验表](docs/device-check.md) 记录。

## 两张画面放在一起看

把当前帧锁定为 A。切换角色、帧号或镜像，再锁定 B。复制 `SC2-` 开头的对照码，在同版播放器中还原。画面和原始值由本机重新读取。可导出两张画面的 JSON。RGB565 编码值的均值只用来核对数据，不能用于比较亮度。

[反馈试用过程](https://shizhen-yi.github.io/shizhen-yi/feedback/?project=P08&task=pair) · [构建与验证](README.md#run-it-locally)
