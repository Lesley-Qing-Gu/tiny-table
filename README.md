# 小饭桌 Tiny Table

我的做菜日记：拍一张，自动抠图，记下菜名和日期。

**打开：** https://lesley-qing-gu.github.io/tiny-table/

## 记录在哪

- `data/dishes.json`：菜名、分类、做过的日期
- `data/img/`：照片

每记一道菜就是一次 commit。仓库是公开的，记录和照片别人也能看到，但只有填了钥匙的设备能改。

## 第一次使用（手机）

1. 用 Safari / Chrome 打开上面的网址，**添加到主屏幕**，再从主屏幕打开。
2. 点右上角的钥匙 →「去 GitHub 领钥匙」。
3. Repository access 选 **Only select repositories → tiny-table**，权限只要 **Contents: Read and write**，然后生成。
4. 把钥匙粘贴回小饭桌。

钥匙只存在这台设备的浏览器里，别提交进仓库。到期或丢了，就在 GitHub 上作废，再领一把。

没网也能记，连上后自动同步。

## 第三方

- 抠图在本机运行，照片不会传给别的服务。模型是 ISNet（quint8，来自 IMG.LY background-removal，AGPL-3.0），运行时是 ONNX Runtime Web 1.21.0（MIT）。
