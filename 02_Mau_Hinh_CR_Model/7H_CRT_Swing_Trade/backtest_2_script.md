# Full Script — 7H CRT Swing Trade Model (Backtest #2): +76.000.000 VNĐ Trong 1 Tuần Giao Dịch

- **Khóa học:** Magic Trader Academy — `#mẫu-hình-cr-model` (`7H CRT SWING TRADE MODEL`)
- **Tên video:** Backtest Swing Trade: +76.000.000 VNĐ trong 1 tuần giao dịch
- **Kênh YouTube:** Tôi Đi Trade Dạo (`@magic.trader` — Trade4Living)
- **Link video:** https://youtu.be/bkmpBnUinSI
- **Thời lượng:** `28:52`
- **Sản phẩm & Khung thời gian:** `XAUUSD` (Gold Spot / U.S. Dollar · OANDA) — **`7h` (H7)** tìm Key level / thanh khoản & **`M5` (5 phút)** tìm mẫu hình vào lệnh
- **Dữ liệu tuần backtest trên biểu đồ:** Thứ Hai `27/04/2026` – Thứ Sáu `01/05/2026` (giờ biểu đồ `UTC+7`, nến `7h` phiên New York mở cửa lúc `18:00`)
- **Ghi chú biên tập:** Toàn bộ 156 phân đoạn từ `0:00` đến `28:43` được trích xuất trực tiếp từ bảng bản chép lời tiếng Việt của YouTube, giữ nguyên 100% nội dung và mốc thời gian giảng dạy; chỉ chuẩn hóa các từ viết tắt/thuật ngữ ICT bị nhận dạng giọng nói tự động (ASR) ghi nhầm âm (ví dụ: *Swing Trade*, *Trade For Living*, *Timeframe*, *7h / H7*, *M5*, *Key level*, *Candle Formation*, *Liquidity*, *Sweep*, *Opening Price (OP)*, *EQ 50%*, *FVG — Fair Value Gap*, *Inversion Gap (iFVG)*, *OB — Order Block*, *PB — Propulsion Block*, *Inducement*, *Counter-trend*, *Risk*, *Stop loss (SL)*, *TP*, *BE — Breakeven*, *PnL*, *CPI*, *Scalping*).

---

## Phần 1: Giới thiệu phương pháp Swing Trade (7h & M5) (`0:00` – `1:24`)

- `[0:00]` Ok, xin chào anh chị em. Chào mừng anh chị em trở lại với kênh Tôi Đi Trade Dạo của mình. Video ngày hôm nay thì mình sẽ tiếp tục thực hiện cái video **backtest**
- `[0:07]` cái học phần **Swing Trade** trong cái khóa học **Trade For Living** của mình. Thì ở một tuần trước đó mình cũng đã **backtest**
- `[0:16]` cái **Swing Trade** này trên cái cặp chỉ số chứng khoán **Nasdaq** của Mỹ. Thì hôm nay mình sẽ **backtest** nó trên cái sản phẩm
- `[0:24]` là **Vàng** (`XAUUSD`) anh chị em nhé. Đó, và anh chị em nào chưa xem video trước thì có thể xem lại trên kênh YouTube của mình. Đó, cái nguyên lý ở video đó mình giải thích rất
- `[0:31]` là rõ ràng. Hai cái **timeframe** mình sử dụng đó là cái gì? **7h** (`H7`) và **M5**. **7h** mình tìm cái vùng **key level**, vùng thanh khoản. Còn
- `[0:39]` **M5** thì nó là cái mẫu hình để mình vào lệnh. Những cái kiến thức này nó sẽ liên quan đến những cái về **candle formation**, về những cái **liquidity**, về những cái tín hiệu đảo chiều, tiếp diễn.
- `[0:51]` Nó đều nằm trong cái khóa học **Trade For Living** của mình. Mình hướng dẫn nó rất là kỹ và anh chị em có... mình để cái thông tin khóa học ở bên dưới cái phần mô tả
- `[0:58]` video nếu anh chị em muốn có một cái phương pháp rõ ràng, có nhiều quy tắc giao dịch rõ ràng, có một cộng đồng anh chị em cùng giao dịch một
- `[1:06]` phương pháp hỗ trợ nhau, và đặc biệt là khi mà tham gia khóa học của mình ấy là anh chị em sẽ tham gia một lần và ở lại mãi mãi anh chị em nhé, được cập nhật
- `[1:14]` miễn phí các cái bài học cũng như là có một cộng đồng để chúng ta cùng trao đổi sinh hoạt hàng ngày. Rồi bây giờ mình sẽ quay trở lại cái nội dung chính của video
- `[1:24]` ngày hôm nay.

---

## Phần 2: Chọn tuần ngẫu nhiên & Ngày Thứ Hai — Lệnh #1 (Sell `iFVG`, `+$1,000`) (`1:24` – `6:30`)

- `[1:24]` Mình sẽ trở lại cái **timeframe 7h** (chọn vùng ngẫu nhiên trên chart) để mình chọn những cái khoảng giá ngẫu nhiên.
- `[1:30]` Anh chị em cứ yên tâm là mình cũng không biết nó là như thế nào đâu. Đó, mình chỉ chọn một cái đâu đó là một
- `[1:40]` vùng giá ngay ở **thứ Hai đầu tuần** thôi. Đó để mình cho nó dễ mà anh chị em. Tức là mình sẽ giao dịch một tuần,
- `[1:49]` chọn một tuần để xem cái việc mà chúng ta **Swing Trade** này nó có hiệu quả hay không. Và
- `[1:57]` nếu như một tuần đó mà ít lệnh giao dịch thì mình sẽ giao dịch sang tuần thứ hai anh chị em nhé. Còn nếu một tuần mình thấy video nó cũng khá là dài khi mà **backtest** này mà thấy ok rồi thì mình sẽ dừng lại.
- `[2:10]` Cái phiên giao dịch của mình vẫn là **phiên New York** anh chị em nhé. Phiên New York nó sẽ...
- `[2:20]` cái phiên đến **11 giờ** (`23:00`) kết thúc này.
- `[2:40]` Chúng ta nên giao dịch — như mình ấy, mình thích giao dịch ở một cái phiên nào đó, vào một cái khoảng thời gian nhất định nào đó thôi anh chị em, chứ mình không muốn là giao dịch nó quá là dàn trải.
- `[2:50]` Mình sẽ xem cái giá bây giờ thì anh chị em thấy là rõ ràng là nó đang gì? Nó đang **sideway** trong một cái vùng giá này
- `[2:59]` thôi. Các cái nến là nó cũng thể hiện là đang **sideway** rồi. Chúng
- `[3:06]` ta có một cái **sweep** cái đỉnh của **phiên Á**.
- `[3:17]` Tuy nhiên nó là một nến tăng. Nếu như mà nó là một nến tăng đấy, mình kỳ vọng là nó sẽ
- `[3:26]` bật tăng lên từ cái vùng **50**, vùng **EQ** này anh chị ạ. Còn nếu nó giảm sâu xuống rồi thì nó sẽ là cái nến giảm.
- `[3:40]` Ok. Đây là cái giá mở cửa — **Opening Price (`OP`)**.
- `[3:52]` Về cái nguyên lý của nến thì anh chị em cũng biết rồi đúng không? Cái này mình giải thích ở cái video trước rồi. Nếu như anh chị em chưa xem thì mình có thể
- `[4:01]` mình xem lại. Nếu như mình kỳ vọng nó là một cây tăng ấy thì nó sẽ phải hình thành cái gì? Cái đáy nến — đáy là cái **râu nến**
- `[4:09]` bên dưới trước đúng không, sau đó nó tăng. Còn ví dụ mình kỳ vọng cây này tăng thì nó phải hình thành
- `[4:16]` cái đáy, tức là cái **râu nến** bên dưới trước. Còn nếu như mà nó là một cây giảm đó, thì nó sẽ phải hình thành cái **râu nến**
- `[4:24]` bên trên trước sau đó nó giảm xuống. Đó, bây giờ mình sẽ cho giá nó chạy để mình xem nào.
- `[4:43]` Ok anh chị em. Ở đây mình sẽ **back** lại một cây nến này nhé.
- `[4:53]` Như mình nói đã **sweep** cái đỉnh, kỳ vọng một cây nến nó giảm đấy thì nó quay lại nó quét cái vùng thanh khoản này. Sau đó nó có cái tín hiệu gì?
- `[5:04]` **Inversion Gap (`iFVG`)**. Cái **Inversion Gap** đây.
- `[5:08]` Và mình sẽ vào lệnh đó (**Sell**). **TP** của mình vẫn **2R**
- `[5:19]` và mình vẫn **risk** đâu đó **500 đô** một lệnh anh chị em nhé. Và nếu **TP** thì nó đạt **1,000 đô**.
- `[5:31]` Chúng ta cùng xem: đó, **TP**!
- `[5:49]` Đó anh chị em thấy đơn giản không? Chúng ta đâu có cần cái **bias**, không cần cái xu hướng gì cả, cấu trúc gì cả. Nó phức tạp ra, phương pháp của mình bỏ qua
- `[5:57]` hết cái đó. Bởi vì gì? Nếu như chúng ta tập trung quá là nhiều vào thời gian phân tích anh chị em, những cái cấu trúc này nó rất là phức tạp,
- `[6:07]` nó không có một quy tắc nào nó rõ ràng về việc xác định cấu trúc đâu. Có thể những cái quy tắc này trông nó dễ dàng nhưng nó vẫn còn những cái điểm yếu,
- `[6:15]` những mặt khuyết điểm nó bù trừ cho nhau thì thành một cái phương pháp với những quy tắc rất là rối. Cho nên là chúng ta không cần tập trung vào cái
- `[6:23]` đấy, mà chúng ta tập trung vào cái hành động giá của nó tại cái thời điểm mà chúng ta giao dịch là ok.
- `[6:30]` Và như vậy thì ngày thứ Hai mình chỉ cần một lệnh như vậy thôi (`+$1,000`). Mình sang ngày thứ Ba anh chị em nhé.

---

## Phần 3: Ngày Thứ Ba — Lệnh #2 (Limit Buy `iFVG`, quản lý BE & chạm TP `+$1,000`) (`6:42` – `12:30`)

- `[6:42]` Với cái ngày thứ Ba thì... đến kết thúc...
- `[7:21]` Cái **Opening Price (`OP`)** của cái cây nến này (`18:00`) và chúng ta lưu ý một chút:
- `[7:30]` tại cái thời điểm này thì nó cũng đã quét cái gì? Cái **liquidity** của cái đáy
- `[7:36]` cây nến giảm khá là mạnh này ở trên đây. Về cơ bản thì xu hướng nó vẫn
- `[7:46]` là một xu hướng giảm: nó chạm vào cái vùng **FVG** anh chị em ạ — nó **sweep** cái cây bên trái và nó chạm **FVG** rồi nó giảm khá là mạnh.
- `[7:54]` Xu hướng nó vẫn là giảm đấy. Tuy nhiên, nếu như mà chúng ta có cái tín hiệu mình đã nói với anh chị em rồi: cái **formation** của **candle** đấy — **Candle**
- `[8:03]` **Formation**, tức cấu tạo hình thành một cây nến — là chúng ta cứ biết là nó sẽ hình thành nến tăng hay nến giảm trước, và từ đó kể cả xu hướng đang là một
- `[8:11]` xu hướng giảm chúng ta vẫn có thể có những lệnh **counter-trend** **buy** lên, sau đó thì chúng ta có thể là **sell** thuận **trend** theo xu
- `[8:19]` hướng xuống. Chúng ta cũng không cần quá quan tâm đến những cái vùng bên trái này
- `[8:27]` đâu, tập trung vào cái vùng giá hiện tại. Rồi mình sẽ tiếp tục cho giá nó chạy. Ok,
- `[8:55]` để mình nhìn lại một chút.
- `[9:06]` Với cái giá này thì rất là khó để chúng ta giao dịch.
- `[9:27]` Ở đây hiện tại chúng ta đã có một cái tín hiệu **Inversion Gap (`iFVG`)**.
- `[9:33]` Nếu như mà đây là một cây nến giảm, mình kỳ vọng là giá nó sẽ quay lại cái vùng giá mở cửa (`OP`) này hình
- `[9:40]` thành cái **râu nến** và giảm. Tuy nhiên thì mình thấy là nó chưa quay lại cái vùng giá mở cửa mà nó giảm khá là mạnh.
- `[9:47]` Có thể là nó sẽ tăng trước rồi hình thành râu nến, sau đó nó mới giảm. Mình vẫn có cơ hội để mình
- `[9:55]` mua lên — mình sẽ vào một cái lệnh **limit** (**Buy Limit**) ở đây anh chị em nhé.
- `[10:25]` Xét về một cái yếu tố để quản lý lệnh anh chị em: thì cái lệnh này mình sẽ **dời SL về entry**
- `[10:35]` khi mà giá nó chạm một cái vùng **OB** tại cây nến này. Nhưng mà thôi mình
- `[10:42]` sẽ để cho giá nó chạy — **win/loss** thì nó sẽ thể hiện rõ. Tuy nhiên
- `[10:50]` ở đây á, nếu như mà mình giao dịch thực tế thì mình sẽ dời **SL** về **entry** — đây cái lệnh này
- `[10:57]` của mình **BE** (Breakeven), nhưng mình cứ để nó chạy nha anh chị em nhé.
- `[11:09]` Tuy nhiên thì bây giờ nó chưa **stop loss** đâu anh chị em.
- `[11:13]` Ở cái thời điểm này thì mình sẽ dời **SL** về **BE** — bảo toàn rủi ro cho cái lệnh này, bởi vì
- `[11:22]` **TP** không đạt và **stop loss** không đạt thì có thể nó sẽ đi ngang, và đi ngang thì mình sẽ không gồng lệnh nữa.
- `[11:41]` Ok. Như vậy cuối cùng thì cái lệnh này của nó cũng đã **TP** rồi anh chị ạ!
- `[11:50]` Như vậy thì ngày thứ Ba vẫn là **1,000 đô** (`+$1,000`).
- `[12:00]` Đó anh chị em thấy là cái nến này nó hình thành cái râu dưới trước rồi nó tăng lên.
- `[12:11]` Như vậy là hai ngày mình đều có hai cái lệnh **win**. Trong vòng một tuần đó anh chị em, mình chỉ kỳ vọng ví dụ như **3 ngày win**, trong đó còn hai ngày còn lại là **2 ngày loss**, hoặc là **1–2 ngày BE**, hoặc
- `[12:20]` là **1 win – 1 BE – 1 loss**, là trong 3 cái ngày **win** đó mình đã có cái lợi nhuận rồi. Đó là cái xác suất
- `[12:28]` trong giao dịch, chứ chúng ta không cần thiết là phải ngày nào cũng phải xanh anh chị em ơi.

---

## Phần 4: Ngày Thứ Tư — Lệnh #3 (Sell `OB / PB` tiếp diễn lúc tin `19:30`, `+$1,000`) (`13:05` – `16:25`)

- `[13:05]` Rồi về cơ bản thì anh chị em thấy là giá nó đã **sweep** cái đáy của ngày hôm trước đây — một cái đáy.
- `[13:17]` Tuy nhiên ấy, cái xu hướng của nó vẫn là xu hướng giảm khi mà nó chạm vào cái vùng **Fair Value Gap (`FVG`)** rất là lớn này và nó giảm.
- `[13:24]` Xác suất cao thì mình xem có cái tin gì đây: buổi tối nó khá nhiều tin,
- `[13:30]` có thể nó sẽ — mấy giờ? **`19:30`** — có thể nó sẽ **sideway** đến **`19:30`**
- `[13:39]` sau đó nó mới bắt đầu có những cái tác nhân để nó di chuyển. Ok thì bây giờ mình sẽ tiếp tục quan sát anh chị em nhé.
- `[13:46]` Về cơ bản ấy mình vẫn nghĩ là nó sẽ giảm thôi bởi vì xu hướng chung của nó vẫn là giảm.
- `[14:04]` `19:30`...
- `[14:24]` Nếu tăng ấy thì cái vùng này nến nó sẽ phá lên trên cái vùng này thì mình sẽ có cái lệnh mình mua.
- `[14:30]` Còn nếu không ạ, thì kỳ vọng nó sẽ gì? Nó cũng lên nhưng mà nó sẽ tạo cái **râu nến** đây và nó giảm.
- `[14:44]` Ok. Như vậy là nó giảm rồi.
- `[14:59]` Rồi những cái **OB** tiếp tục tiếp diễn thôi thì mình sẽ bán xuống (**Sell**).
- `[15:19]` Đó.
- `[15:22]` Vì sao mình nói **OB / PB** tiếp diễn? Vì anh chị em mới thấy là nó chạm vào cái vùng **Fair Value Gap (`FVG`)** đây thôi.
- `[15:29]` Sau đó thì nó phá qua một loạt những cái **series** những cái nến tăng — đây là nến tăng cuối cùng trước khi mà nó giảm lại. Nó không phải cây này đâu anh
- `[15:38]` chị em, cây này khá là đơn giản (`TP +$1,000`).
- `[15:59]` Đôi khi ấy anh chị em ạ, có những cái **râu nến** nó rất là nhỏ như thế này.
- `[16:04]` Thậm chí có những cái nến nó không có râu. Đó thì cái **candle formation** anh chị em thấy này, nó đều không có râu luôn.
- `[16:11]` Những cái nến này thể hiện cái lực rất là mạnh anh chị em nhé.
- `[16:17]` Cho nên là vì thế chúng ta sẽ phải tìm những cái **setup** tiếp diễn thôi.
- `[16:25]` Rồi mình sẽ sang cái ngày tiếp theo (Thứ Năm).

---

## Phần 5: Ngày Thứ Năm — Lệnh #4 & #5 (2 lệnh Buy bị Loss, `-$1,000`) (`17:12` – `23:50`)

- `[17:12]` Rồi cái giá mở cửa (`OP`) của cây nến **7 giờ** (`18:00`) tiếp theo của phiên Mỹ.
- `[17:24]` Chúng ta có một cái đỉnh của cái cây **7h** — một cái **key level** đây. Về cơ bản thì đây là một cây nến nó thể hiện một cái lực rất là mạnh. Tuy nhiên nó đang chạm
- `[17:33]` vào một cái vùng **FVG** này.
- `[17:38]` Thường những cái cây nến mạnh như này anh chị em ạ, cái lực của nó khá là mạnh rồi. Đôi khi
- `[17:45]` nó sẽ hết cái chất xúc tác để nó tạo ra những cái
- `[17:54]` pha di chuyển tiếp và nó cần tích lũy lại.
- `[17:59]` Cho nên là có thể — và sắp tới lại có tin nữa — có thể nó sẽ tích lũy ở đây, sau đó nó mới hình thành cái xu hướng tiếp theo. Nên mình sẽ kiên nhẫn chờ đợi anh chị em nhé.
- `[18:09]` Và đơn giản nếu như mà nó tích lũy lại thì nó tích lũy ở quanh cái phần này thôi anh chị em — đó, phần màu xanh này,
- `[18:17]` cái vùng này. Còn nếu như tích lũy nó quá sâu thì nó thể hiện là cái bên bán nó có lực, lúc đó thì mình sẽ không thích nó là một cái xu hướng tăng.
- `[18:51]` Nếu như mà nó là một cây nến tăng anh chị em, thì mình muốn là nó hình thành những cái **râu nến** (dưới) sau đó nó tăng.
- `[19:03]` Đó **sweep** một cái **liquidity** ở đây, à tuy nhiên cái **liquidity** này chưa có gì là chắc chắn cả anh chị em, dưới đây
- `[19:11]` nó còn một cái **inducement**, sau đó một cái vùng **FVG** khá là rộng ở đây nữa.
- `[19:19]` Những cái vùng mà như thế này thường là những cái vùng thanh khoản nó đi cong cong thế này.
- `[19:34]` Rồi về cơ bản thì mình sẽ **back** lại cái nến này đã.
- `[19:43]` Ok.
- `[19:56]` Mình sẽ vào một cái lệnh **limit** ở đây anh chị nhé (**Buy Limit** — Lệnh #4).
- `[20:01]` **Buy** lên. Bởi vì sao? Đây là cái tín hiệu đảo chiều sau khi nó giảm quét thanh khoản rồi nó tăng,
- `[20:10]` và nó đang ở dưới vùng giá mở cửa (`OP`), tức là gì: cái râu nến khả năng nó đã hình thành.
- `[20:18]` Ok. Đó, thanh khoản rất là nhiều. **SL** (`-$500`) không vấn đề gì anh chị ạ.
- `[20:28]` Tiếp tục **SL** thì tìm kiếm thêm một lệnh nữa thôi. Đó, nó lấy tận thanh khoản đây.
- `[20:49]` Nếu nó phá qua được cái vùng này mình sẽ **buy** lên chỗ này. Nó đang có tín hiệu rất mạnh khi lấy vùng thanh khoản này rồi.
- `[21:06]` Nó đi tích lũy trong cái vùng giá khá là quan trọng, anh chị em thấy không?
- `[21:27]` Ok để mình xóa cái này đi và...
- `[21:35]` cái vùng mình chờ đợi nó sẽ là một cái vùng mới này.
- `[21:41]` Tuy nhiên á phải lưu ý cái **FVG** trên này đã, xem phản ứng thế nào. Rồi với cái
- `[21:52]` việc mà **FVG** này không đẩy được giá xuống thì mình sẽ mua lên thôi (**Buy** — Lệnh #5).
- `[22:03]` Thông thường anh chị em, nếu cứ gặp **FVG** này thì những cây nến giảm này nó sẽ tiếp tục nó đẩy giá xuống luôn.
- `[22:12]` Tuy nhiên anh chị em thấy là gì: một cây giảm thôi sau đó nó chạm rồi nó bật tăng lại. Mặc dù nó chưa phá được cái vùng **FVG** này, tuy nhiên thì mình vẫn mua nhé anh chị em.
- `[22:47]` Đó một cái **position** mà giữ khá là lâu và hai lệnh ngày hôm nay chúng ta đã bị **SL**.
- `[22:56]` Tổng kết lại là đến ngày thứ Năm chúng ta đã trừ đi **1,000 đô** (`-$1,000`).
- `[23:07]` À cái lệnh này **500** (`-$500`), lệnh này **500** (`-$500`), rồi không có vấn đề gì cả.
- `[23:15]` Mình đã nói rồi, kỳ vọng của mình là gì?
- `[23:17]` Có **3 ngày win**, **2 ngày loss**, hoặc là trong 2 ngày còn lại là **1 loss – 1 BE** hoặc là **2 BE**. Thì chúng ta đã có 3 ngày
- `[23:24]` **win** và đến một ngày chúng ta bị **loss** rồi. Còn đến ngày cuối vẫn có thể là một cái lệnh **loss**.
- `[23:31]` Cái thực tế giao dịch nó sẽ là như thế anh chị em nhé.
- `[23:47]` Chứ để mà kỳ vọng nó cao quá anh chị em sẽ rất khó giao dịch.

---

## Phần 6: Ngày Thứ Sáu — Lệnh #6 (Tin CPI, Sweep OB + `PB` + `iFVG` Buy, `+$1,000`) (`24:44` – `26:30`)

- `[24:44]` À mình nhầm anh chị ạ: cái giá mở cửa (`OP`) của nó ở đây — cây **18 giờ** là cây này, giá mở cửa của nó ở đây.
- `[24:54]` Chúng ta có một cái đáy đây. Giá đi vào khá là sâu trong một cái vùng **range** chỗ này rồi.
- `[25:10]` Rồi chúng ta xem là nó có cái tin tức gì: **CPI**.
- `[25:25]` Ok. Ok.
- `[25:32]` Quét thanh khoản một cái **OB**.
- `[25:40]` Ở đây mình sẽ... cây nến này mình sẽ vào lệnh (**Buy** — Lệnh #6), **SL** bên dưới.
- `[25:55]` Rồi (**TP `+$1,000`**). Đó, giao dịch nó đơn giản như vậy thôi.
- `[26:06]` Vì sao mình mua cái lệnh này anh chị em? Bởi vì mình thấy là gì:
- `[26:09]` cái thứ nhất là nó đã có cái tín hiệu đảo chiều một lần là quét thanh khoản đây,
- `[26:16]` cộng với những cái **Inversion Gap (`iFVG`)** này — nó chạm lại cái **Inversion Gap** này tăng tiếp, tạo cái **OB**, đây là cái **PB** (`Propulsion Block`) của
- `[26:25]` mình, mình mua lên. Và đây là ngày thứ Sáu.

---

## Phần 7: Tổng kết tuần giao dịch (`+3,000 USD` / `+76.000.000 VNĐ`) & Tâm lý giao dịch (`26:25` – `28:43`)

- `[26:25]` Như vậy mình sẽ tổng kết lại một tuần vừa rồi xem
- `[26:33]` cái lợi nhuận giao dịch của chúng ta nó như thế nào anh chị em nhé.
- `[26:37]` Ở thứ Hai chúng ta sẽ có 1, 2, 3,
- `[26:43]` 4, 5, **6 lệnh** — tổng
- `[26:51]` **6 lệnh**:
- `[26:58]` **Thứ Hai win**, **Thứ Ba win**, và **Thứ Tư win**; **Thứ Năm 2 lệnh loss**; **Thứ Sáu win**. Như vậy
- `[27:05]` là chúng ta sẽ có **4 Win, 2 Loss** (`4W - 2L`).
- `[27:21]` **PnL** của chúng ta sẽ là: **4 win** là **`+$4,000`**, trừ đi **`$1,000`** (2 loss) là còn **`+$3,000`** (tương đương **+76.000.000 VNĐ**).
- `[27:36]` Đó anh chị em thấy là gì? Với một cái phương pháp nó khá là đơn giản đúng không? Chúng ta không cần phân tích xu hướng
- `[27:44]` hay cấu trúc nặng nề về những cái kiến thức phức tạp gì đó cả. Mà đây là gì? Chúng ta chờ đến cái khung giờ nhất
- `[27:51]` định đó là **phiên New York** và áp dụng **candle formation** — cái nguyên lý hình thành của các cây nến —
- `[27:59]` thì chúng ta cũng có thể tìm được ra cái xu hướng để chúng ta giao dịch rồi.
- `[28:04]` Như mình đã nói rồi, anh chị em không kỳ vọng là 5 ngày chúng ta win cả 5, mà như mình nhắc lại là: với bản thân mình một tuần mình chỉ kỳ vọng có
- `[28:12]` **3 lệnh win / 3 ngày win**. Hai ngày còn lại có thể là **2 ngày BE**, **2 ngày loss**, hoặc là **1 BE – 1 loss**, thì cuối cùng chúng
- `[28:23]` ta vẫn có lợi nhuận trong cái tuần đó — là chúng ta thành công, là phương pháp đạt yêu cầu.
- `[28:28]` Rồi thì mình nhắc lại nhé, đây là một cái học phần **Swing Trade** trong khóa học **Trade For Living** của mình.
- `[28:35]` Nếu như anh chị em nào thấy nó phù hợp có thể tham khảo thông tin khóa học ở phần mô tả video. Trong khóa học của mình còn có các học phần
- `[28:43]` **Scalping** nữa, và nó cũng đơn giản như thế này hoặc thậm chí còn đơn giản hơn như thế này nữa anh chị em nhé. Rồi xin chào và hẹn gặp lại anh chị em ở những video tiếp theo.
