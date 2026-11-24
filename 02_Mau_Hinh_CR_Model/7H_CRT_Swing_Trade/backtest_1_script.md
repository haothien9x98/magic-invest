# Full Script — 7H CRT Swing Trade Model (Backtest #1): Backtest swing trade 1 tuần giao dịch

- **Khóa học:** Magic Trader Academy — `#mẫu-hình-cr-model` (`7H CRT SWING TRADE MODEL`)
- **Tên video:** Backtest swing trade 1 tuần giao dịch
- **Kênh YouTube:** Tôi Đi Trade Dạo (`@magic.trader`)
- **Link video:** https://www.youtube.com/watch?v=aTarNq4sPMA
- **Thời lượng:** `25:02`
- **Ngày đăng tải:** `2026-09-13` (Backtest dữ liệu lịch sử tuần `07/04/2026 – 10/04/2026`, múi giờ chart `UTC+7`)
- **Cặp & Khung thời gian:** `US 100 Cash CFD` (`FXCM`) đối chiếu **SMT Divergence** với `US SPX 500 Cash` (`Blueberry`); HTF **`7H` (`7 hours`)** — LTF **`M5` (`5 phút`)**.
- **Ghi chú biên tập:** Nội dung được trích xuất đầy đủ 147 phân đoạn từ `0:00` đến `24:57` trong bảng Transcript tiếng Việt gốc của YouTube, giữ nguyên 100% ý nghĩa và mọi mốc thời gian giảng dạy; chuẩn hóa các lỗi chính tả nhận dạng giọng nói tự động (ASR) cho thuật ngữ ICT (ví dụ: *Trade For Living*, *scalping*, *swing trade*, *timeframe*, *7H*, *sweep*, *râu nến*, *liquidity*, *FVG*, *iFVG*, *CSD — Change in State of Delivery*, *Propulsion Block (PB)*, *Breakaway Gap*, *Inside Bar*, *SMT Divergence*, *Stop loss*, *TP*, *quỹ Futures / CFD*, *dời SL về entry*; các mốc lợi nhuận ở đoạn tổng kết `+$1,000` và tổng `+$3,300` bị ASR nghe nhầm thành `100`/`200`/`3000 300` được đối chiếu chuẩn theo chính con số hiển thị trên biểu đồ trong video).

---

## Phần 1: Giới thiệu mô hình `7H CRT Swing Trade` (`0:00` – `2:17`)

- `[0:00]` Xin chào anh chị em. Chào mừng anh chị em trở lại với kênh **Tôi Đi Trade Dạo** của mình. Ở video ngày hôm nay thì mình sẽ tiếp tục ở cái series **backtest** cái khóa
- `[0:07]` học **Trade For Living** của mình. Thì cái phương pháp hôm nay mình **backtest** nó sẽ khác một chút so với **scalping** ở những
- `[0:16]` cái **timeframe** nhỏ. Thì hôm nay mình sẽ mang cái hơi hướng là phân tích ở những cái **timeframe** lớn hơn. Thì hai cái **timeframe** mình sử dụng đó là cái **timeframe 7 giờ** (`7H`)
- `[0:24]` để mình xác định cái xu hướng, những cái vùng thanh khoản chính và **timeframe 5 phút** (`M5`) để tìm các cái setup vào lệnh. Đó và
- `[0:33]` mình cũng chỉ giao dịch ở phiên New York thôi anh chị em nhá. Vì đây mình **backtest** cái chỉ số chứng khoán của Mỹ á. Đó thì mình sẽ
- `[0:41]` giao dịch bắt đầu từ đâu đó khoảng cái cây **7H** lúc **19:00** bắt đầu. Đó thì mình sẽ bắt đầu giao dịch ở cái khoảng thời
- `[0:49]` gian như vậy. Đó bây giờ mình sẽ quay lại cái **timeframe** ngày (`1D`) và mình chọn một cái khoảng thời gian nhất định nhá anh chị em. Đó mình sẽ bắt đầu từ thứ Hai đi.
- `[0:59]` Đâu đó gần gần đây thôi cho nó có cái dữ liệu. *[ho]*
- `[1:06]` *[hắng giọng]*
- `[1:22]` Ok, bây giờ mình sẽ cho giá nó chạy vào cái phiên New York đã anh chị em.
- `[2:09]` Rồi
- `[2:11]` *[hắng giọng]*

---

## Phần 2: Ngày giao dịch 1 (`Tue 07/04/2026` — chart ghi nhãn `Mon: +$500`): Quy tắc hình thành râu nến 7H, Lệnh #1 `-$500` & Lệnh #2 `+$1,000` (`2:17` – `7:19`)

- `[2:17]` ở đây là cái thời điểm mà cái cây **7H** của cái phiên New York nó mở cửa. Được chưa?
- `[2:26]` *[hắng giọng]* Thì mình sẽ nhìn qua cái **timeframe 7 giờ** (`7H`) của mình thì mình thấy là gì?
- `[2:35]` Giá nó đang có những cái tín hiệu nó khi nó chạm vào một cái đỉnh này đó thì bắt đầu nến nó đã bắt đầu có cái tín hiệu
- `[2:42]` **sweep** các cái cây bên cạnh và đóng nến lại trong cái **range** của nó. Và sẽ tương tự như vậy khi mà vào cái cây **12 giờ** đúng
- `[2:50]` không? mình cũng thấy là nó tôn trọng cái đỉnh này và nó tiếp tục nó **sweep** cái cây bên trái và đóng nến lại trong **range**
- `[2:58]` thì cái cây tiếp theo có thể nó sẽ là xác suất là một cây giảm. Như vậy thì mình sẽ tìm những cái setup mình sẽ bán
- `[3:06]` xuống, có thể là bán đến những cái vùng **liquidity** ở bên dưới này. Ok.
- `[3:15]` Khi mà chúng ta muốn bán xuống ấy thì ở cái **timeframe** nhỏ anh chị em, giá nó phải quay lại
- `[3:22]` đó **sweep** một cái thanh khoản nào đấy để nó hình thành cái râu nến trên của cây nến **7H** lúc **19:00** trước, sau đó
- `[3:30]` thì nó mới giảm được. Còn nếu như mà nó đi trái với quy luật của một nến giảm mà nó lại giảm xuống trước, nó quét thanh
- `[3:38]` khoản rồi nó tăng cái này thì là rõ ràng là chúng ta có thể là giao dịch **counter-trend** — nó đơn giản như vậy thôi anh chị em nhá.
- `[3:45]` Các cái phân tích của mình thì nó khá đơn giản và đây cũng là những kiến thức cái khóa học mình mới cập nhật — sorry anh chị em, mình mới cập nhật
- `[3:53]` cho anh chị em ở trong khóa học là **Trade For Living**, cập nhật mới hoàn toàn cái kiến thức của cái khóa học.
- `[4:08]` Ok. Ở đây mình thấy là nó có một cái vùng **FVG** bây giờ nó đã thành cái **iFVG**.
- `[4:15]` Giá nó cũng đi vào như mình đã nói cái kịch bản: nó đi vào nó **sweep** lấy cái thanh khoản ở cái **timeframe** nhỏ
- `[4:22]` và bắt đầu nó có tín hiệu đảo chiều. Như vậy thì mình sẽ **sell** một cái lệnh luôn ở đây.
- `[4:29]` Mình **SL** trên này, **TP** của mình vẫn là **2R fix cố định** và giả sử như mình **risk** mỗi lệnh này là **500**
- `[4:37]` **đô** anh chị em nhá, thì mình sẽ xem cái lệnh này của mình nó như thế nào.
- `[4:45]` Ok, như vậy thì nó phản ứng với cái vùng **FVG** này nó tăng và cái lệnh này của mình đã **stop loss**, đó trừ **500 đô** (`-$500`).
- `[4:58]` Mỗi phiên giao dịch mình sẽ tìm kiếm **hai lệnh**, nếu mà lệnh đầu nó bị **stop loss** anh chị em nhá. Đó
- `[5:06]` mình vẫn thấy là nó vẫn tôn trọng cái thanh khoản này thôi. À nếu như bây giờ nó đóng nến xuống bên dưới
- `[5:14]` nó tạo cái tín hiệu đảo chiều đây thì mình vẫn tiếp tục mình **sell** xuống.
- `[5:23]` Ok. Như vậy thì đã đủ cái điều kiện để mình **sell** rồi. Khi nó quét thanh khoản ở trên này anh chị em và nó tạo cái tín hiệu đảo chiều đây.
- `[5:35]` Đó thì mình sẽ **sell** vào cái này.
- `[5:45]` Ok.
- `[5:50]` Đó. Như vậy thì cái lệnh thứ hai của mình đã **win** và cái lệnh này là cộng là **1.000 đô** (`+$1,000`).
- `[6:05]` Và anh chị em thấy là gì? Cái lệnh của mình nó khá đơn giản đúng không anh chị em? Phân tích cũng
- `[6:14]` không có cái gì phức tạp cả. Đó, chúng ta chỉ có là tìm các cái vùng thanh khoản và chúng
- `[6:23]` ta dự đoán được cái xác suất nó như thế nào. Từ đó chúng ta sẽ giao dịch được thôi.
- `[6:49]` Rồi mình sẽ tiếp tục nhá, chuyển sang ngày tiếp theo.
- `[6:55]` Ờ như vậy ở đây là ngày thứ nhất *(speaker nói nhầm thành thứ hai)* và cái lãi của mình chỉ là **500 đô** (`+$500`) vì
- `[7:03]` mình có một lệnh thua, một lệnh win, một loss.

---

## Phần 3: Ngày giao dịch 2 (`Wed 08/04/2026` — chart ghi nhãn `Tue: +$1,000`): Sweep đỉnh HTF trên 7H & Counter-sell Lệnh #3 `+$1,000` (`7:19` – `10:53`)

- `[7:19]` Sorry anh chị em, mình back lại một chút. Ờ đây là cái cây nến **12 giờ** rồi.
- `[7:40]` Ở đây thì anh chị em thấy là giá nó đang lấy những cái thanh khoản ở trên những cái đỉnh khá là quan trọng ở đây.
- `[7:51]` Đó và nó tăng và tiếp tục nó tăng.
- `[7:55]` Ờ nếu như ấy mà cái cây nến — à đây là cây nến **12 giờ**
- `[8:03]` ờ nó đóng cửa ở đây, à chờ mình một chút để mình...
- `[8:14]` Rồi đó, nó đóng cửa đây. Này anh chị em thấy bắt đầu nó vẫn là tăng đúng không?
- `[8:26]` Tuy nhiên thì nó lấy cái vùng **liquidity** thì bất kỳ khi nào nó cũng đều có thể nó giảm lại bởi vì cái quy tắc của nó mà: nó đi từ cái vùng **liquidity** này đến vùng
- `[8:34]` **liquidity** khác. Và nếu như là một cây tăng thì rõ ràng chúng ta sẽ cần hình thành là gì? Giá nó sẽ phải đi vào quét
- `[8:42]` thanh khoản ở dưới này rồi nó tăng để nó hình thành cái râu nến. Đó. Tuy nhiên thì cây nến này nó đang tăng, có thể nó đang đi lên để hình thành cái râu nến
- `[8:51]` trên, trở thành cây nến giảm. Nếu có điều kiện chúng ta có thể **counter sell**, đánh một cái lệnh **sell** đúng không? Đó, nó đơn giản vậy thôi anh chị em.
- `[9:01]` Đó, và anh chị em thấy là gì? À nó lấy cái thanh khoản của **internal**, lấy cái thanh khoản của cái **external** là cái đỉnh của phiên London đó, nó tạo ra những cái
- `[9:09]` vùng **iFVG**, à tạo ra những cái vùng **Change in State of Delivery (CSD)** chính là cái này.
- `[9:19]` Đồng thời nó hình thành một cái cây nến ngược anh chị em ạ. Tức là gì? Nến tăng thì bao giờ nó cũng phải hình thành râu trước, râu đáy trước đó xong nó
- `[9:28]` tăng. Cái này nó hình thành cái đỉnh trước. Đó như vậy mình có thể là **counter sell** một cái lệnh xuống.
- `[9:39]` Mình bán xuống đó mình sẽ để cố định **2R** anh chị em nhá.
- `[9:49]` Đó cái lệnh này thì mình cũng cộng **1.000 đô** (`+$1,000`).
- `[10:26]` Ok, mình sẽ chuyển sang cái ngày tiếp theo. Và đây là cái ngày thứ ba.
- `[10:32]` Cộng **1.000 đô** (`+$1,000`) anh chị em nhá.

---

## Phần 4: Ngày giao dịch 3 (`Thu 09/04/2026` — chart ghi nhãn `Wed: +$1,000`): Inside Bar vùng Discount, FVG 7H, Breakaway Gap & Lệnh #4 PB Long `+$1,000` (`10:53` – `14:53`)

- `[10:53]` Sorry anh chị em, mình back lại một chút. Mình xác định nhầm cái ngày của nó.
- `[11:03]` Ở đây cơ. Đó, đây chính là cái nến mà mình cần.
- `[11:22]` Ờ về cái nến này đó anh chị em thì tất cả nó đang là một cái **Inside Bar** trong **range** của một cái cây nến khá là lớn như này đó.
- `[11:31]` Ờ tuy nhiên á thì nếu mà xét về những cái vùng **Premium / Discount** đó anh chị em thì chúng ta đang ở vùng **Discount** để
- `[11:39]` có thể mua lên. Vì sao mình mua lên? Bởi vì anh chị em thấy là nó cũng chạm vào một cái **FVG** của cái **timeframe 7H** (`H7`) khá là mạnh ở đây đó. Và nó không giảm nữa.
- `[11:50]` Bắt đầu nó có những cái tín hiệu **sweep**, nó đóng nến lại ở trong — à cái cây nến **7 giờ** nó đóng nến lại như thế này thì có
- `[11:58]` thể lại đang ở vùng giá vùng **Discount**, có thể là chúng ta mua lên được.
- `[12:04]` Ok mình xóa bớt những cái này đi cho nó sạch cái biểu đồ.
- `[12:09]` Ờ mình sẽ đi vào cái cây nến mở cửa của cây nến **19 giờ**.
- `[12:17]` Ờ và nếu như anh chị em thấy là nếu như chúng ta dự đoán mà nó là một cây tăng tiếp theo đúng không? Thì rõ ràng là chúng ta có thể thấy là ở đây nó còn một cái **FVG** của **7H** (`H7`).
- `[12:29]` Đó, có thể nó tăng đến đây.
- `[12:32]` Đó, nếu chúng ta **target** có thể **target** đến cái vùng này.
- `[12:38]` Và nếu như mà nó là một cây tăng thì rõ ràng là nó sẽ phải hình thành cái râu nến trước đó, sau đó mới tăng. Còn nếu
- `[12:45]` như nó hình thành cái đỉnh trước thì rõ ràng chúng ta lại có thể **sell** được. Ok. Dưới này nó tăng rất là mạnh. Mình cũng thấy nó đang tạo ra
- `[12:53]` những cái tín hiệu, kể cả những cái tín hiệu **Change in State of Delivery (CSD)** đảo chiều cộng với những cái **Breakaway Gap** đó thì là một cái tín hiệu tăng khá là tốt.
- `[13:27]` Ờ anh chị em thấy là khi mà nó giảm ấy, nó giảm về một cái vùng **FVG** này. Sau đó nó tạo cái tín hiệu là cái tín hiệu
- `[13:36]` **PB (Propulsion Block)** tức là nó tiếp diễn trong một cái xu hướng tăng này. Đó thì mình có thể là vào lệnh ở cây nến này. Tuy nhiên thì
- `[13:44]` mình sẽ vào nến này, mình **SL** bên dưới này, **TP** lên.
- `[13:58]` Ok.
- `[14:00]` Khi vào phiên nó giật khá là mạnh đúng không anh chị em? Tuy nhiên thì nó cũng **SL** ở mức an toàn rồi cho nên là
- `[14:11]` cho nên là cái lệnh của chúng ta vẫn **TP** thôi. Đó thì đây là cái ngày thứ tư *(label chart ghi `Wed: +$1000`, thực tế là Thứ Năm `09/04`)*
- `[14:22]` mình sẽ sang ngày thứ năm *(ngày tiếp theo — Thứ Sáu `10/04`)*.

---

## Phần 5: Ngày giao dịch 4 (`Fri 10/04/2026` — chart ghi nhãn `Fri: +$800`): SMT Divergence với SP500, Tin CPI, Lệnh #5 Short & Quy tắc đóng lệnh `00:00` (`14:53` – `21:48`)

- `[14:53]` Rồi chúng ta cùng phân tích cái **timeframe** lớn trước. **Timeframe** lớn là anh chị em thấy bắt đầu nó đến một cái đỉnh quan trọng như mình nói của
- `[14:59]` cái cây nến mẹ lớn thế này đó. Bắt đầu là liên tục nó quét này, rút chân, rút chân lại này. À đến thậm chí là cây
- `[15:07]` này nó cũng rút chân lại cơ. Đó cây này thì à
- `[15:15]` nó chưa quét cái đỉnh nhưng có thể nó đã có **SMT** với **SP500**.
- `[15:22]` Đó tức là gì? **SP500** nó đã quét lên rồi.
- `[15:25]` Nó đã quét như thế này lên rồi đó. Nhưng **Nasdaq** thì nó chưa quét thì nó tạo ra
- `[15:30]` cái **SMT** như này. Ok. Ờ mình cho giá nó vào cái cây nến mới đây.
- `[15:50]` Và mình check lại qua một chút cái **SP500** nhá, xem nó có...
- `[15:57]` Ờ đúng, anh chị em thấy là gì: nó có quét đấy đúng không? Như mình đã nói **SP500** nó **sweep** rồi còn cái **Nasdaq** nó
- `[16:05]` chưa thì rõ ràng nó là cái tín hiệu **Divergence** của nó rồi. Ok.
- `[16:12]` Và với cái tín hiệu này thì tạm thời mình thấy nó đã có một cái tín hiệu đảo chiều ở đây của cái **Change in State of Delivery (CSD)** đây.
- `[16:23]` Và nếu như cây này nó là cây giảm, chúng ta dự đoán nó là cây giảm đúng không? Thì nó quét rồi nó sẽ giảm,
- `[16:30]` chúng ta sẽ **sell** xuống này. Và nếu như đây là một cái cây giảm thì rõ ràng là giá nó sẽ phải quét cái thanh khoản ở
- `[16:36]` trên trước, nó tạo cái đỉnh cây nến — cái râu đỉnh trên — và sau đó thì nó mới giảm được. Cho nên mình sẽ chờ đợi nó quét một cái gì đó ở trên.
- `[16:54]` Ngày này nó có cái tin gì đó mà — à cái tin **CPI** anh chị em ạ. Thảo nào nó
- `[17:02]` quét khá là mạnh. Ok. Hiện tại thì nó sẽ có hai cái tín hiệu đảo chiều. Một là cái **FVG** ở đây, nếu nó đảo chiều nó thành
- `[17:10]` cái **iFVG** thì nó là một cái tín hiệu đảo chiều.
- `[17:13]` Hai nữa nó sẽ có một cái **Change in State of Delivery (CSD)** ở đây nữa thì nó cũng là một cái tín hiệu đảo chiều và cái yêu cầu quét thanh khoản nó cũng đã quét rồi anh chị ạ.
- `[17:24]` Đó mình chờ... À.
- `[17:45]` Ok.
- `[17:55]` Chờ thêm xác nhận anh chị em nhá. Nó vẫn chưa tạo tín hiệu đảo chiều, mặc dù mình đã thấy có cái lực bán xuống, chúng ta cứ **confirm** cho nó chắc chắn.
- `[18:12]` Ừ, có vẻ nó không muốn xuống anh chị em ạ. Nó phản ứng rất là mạnh với những cái vùng này. Nó lại tạo ra những cái **iFVG** ngược lại cộng với **FVG** tăng.
- `[18:25]` Đó thì mình sẽ đảo chiều, mình sẽ cho nó thành một cái **view buy**, tiếp tục một cái nến tăng.
- `[18:31]` À bởi vì nó đã... mình xem lại một chút
- `[18:41]` cái cây nó tăng. Nếu nó tăng ấy thì mình muốn nó hình thành cái râu nến ở bên dưới cái **19 giờ** này. Đấy nhưng hiện tại
- `[18:49]` thì nó đang giao dịch ở bên trên, mình sẽ không vào cái lệnh mua nhá.
- `[19:10]` Rồi sorry anh chị em mình bấm hơi nhanh.
- `[19:15]` À như vậy là đây nó sẽ là một cây nến giảm xác suất bởi vì tín hiệu **Change in State of Delivery (CSD)** này,
- `[19:24]` à cái **iFVG** này, à cái **gap** giảm (`FVG` giảm) này,
- `[19:33]` mình sẽ vào lệnh này.
- `[19:47]` Bởi vì như mình đã nói, nếu như là nó cây tăng thì nó phải hình thành cái râu nến ở bên dưới cái đường **19 giờ** này
- `[19:54]` trước cái giá mở cửa của nó. Còn bây giờ ấy nếu như nó hình thành cây giảm thì rõ ràng là nó sẽ hình thành cái râu nến ở trên
- `[20:01]` trước đó. Cho nên là đóng nến đỉnh trước nên mình sẽ bán xuống.
- `[20:16]` Ok anh chị em. À thông thường ấy đây là cái thời điểm **12 giờ** (`00:00`), **12 giờ** đó là mình sẽ đóng nến, mình sẽ cắt lệnh tại cái thời điểm này luôn.
- `[20:28]` Mình sẽ không giữ qua sau **12 giờ** bởi vì đây là cái giờ kết thúc giao dịch rồi đó. Cho nên cái lệnh này mình sẽ đóng ở đây anh chị em nhá. Đóng ở đây và
- `[20:36]` nó được là **1.64R** tương đương với khoảng **800 đô** (`+$800`).
- `[20:44]` À cái này mình sẽ không giữ lệnh qua đêm vì là khi mà giao dịch **quỹ Futures** anh chị ạ, nó không cho mình giữ lệnh qua đêm
- `[20:51]` và mình sẽ chỉ cắt đến **12 giờ**. Dù giá nó ở đâu mình cũng cắt thôi. Những cái này mình cũng đã từng chia sẻ với anh chị em rồi.
- `[20:59]` Xem cái này nó có đạt được **TP** không đúng không ạ? Và anh chị em thấy là gì? Ờ đấy ở đêm ấy nó có một cái gì đó đúng đó **5:00 sáng** của phiên ngày hôm sau nó có
- `[21:07]` một tin thì nó giảm rất là mạnh. Thì nếu như anh chị em nào đánh ở những **quỹ CFD** mà giữ cái lệnh qua đêm thì có thể **hold** cái lệnh này. Nhưng mà đến đây là mình
- `[21:16]` thấy là cắt nó cũng hợp lý rồi. Đêm chúng ta không quản lý được lệnh. Đó tuy nhiên ấy thì các **quỹ CFD** ấy anh chị em nó vẫn cho anh chị em là giữ lệnh qua
- `[21:24]` đêm, anh chị em vẫn có thể giữ được nhá, **dời SL về entry** (`BE`) và giữ được. Đó thì cái lệnh này vẫn là một lệnh **win**. Và đây là cái ngày thứ sáu thôi.

---

## Phần 6: Tổng kết tuần giao dịch (`+$3,300` / 4 ngày) & Thông điệp phương pháp (`21:39` – `25:02`)

- `[21:39]` **R 800** (`+$800`).
- `[21:48]` Đây là thứ Năm thôi, mình có vẻ hơi bị nhầm với ngày đấy.
- `[21:57]` Đây là thứ Tư, thứ Ba.
- `[22:10]` Và đây là thứ Hai *(thực tế trên trục chart là Thứ Ba `07/04` — speaker nhận ra mình lỡ bỏ qua Thứ Hai `06/04`)*.
- `[22:18]` Ok. Như vậy mình tổng kết lại một tuần giao dịch với cái phương pháp **swing trade**, giao dịch ở những cái **timeframe** lớn hơn là **scalping** anh chị em
- `[22:27]` nhá. Thì chúng ta có 5 ngày giao dịch, 5 ngày giao dịch đó.
- `[22:34]` Ở ngày thứ nhất *(label `Mon`)* chúng ta có một lệnh **loss** và một lệnh **win**. Chúng ta dương là **500 đô** (`+$500`).
- `[22:49]` Ngày thứ ba... ờ ngày thứ ba không biết lệnh của mình nó như thế nào.
- `[23:09]` Đây là thứ Ba.
- `[23:13]` Ồ như vậy là mình đã bỏ sót một ngày thứ Hai.
- `[23:21]` Ok thôi được rồi. Mình coi như mình giao dịch **4 ngày** anh chị em.
- `[23:32]` Ờ **500 đô** này đúng không? Các phương pháp thì nó thế thôi, mình bị nhầm một chút vì khi mà mình đánh dấu những cây **7 giờ** (`7H`) có thể bị **next** sang ngày hôm sau mất.
- `[23:43]` Hai lệnh này, một lệnh ngày thứ Tư *(label `Wed` — thực tế `09/04`)* **win** này là **1.000 đô** (`+$1,000`, *ASR: 100*) này. Ngày thứ Năm *(label `Tue` — thực tế `08/04`)* **win** này
- `[23:52]` **1.000 đô** (`+$1,000`, *ASR: 200*) này. Ngày thứ Sáu (`Fri`) **win** này **800 đô** (`+$800`), tổng **3.300** (`+$3,300`, *ASR: 3000 300*)
- `[24:01]` **3.300 đô** đó trong **4 ngày giao dịch**.
- `[24:15]` Thì anh chị em thấy là gì? Ờ mọi cái thì anh chị em thấy mình phân tích giao dịch nó thật rất là đơn giản đúng không? Đó không có cái gì phức tạp cả. Chỉ với một
- `[24:23]` hai cái **timeframe** thôi, **7 giờ** (`7H`) và **5 phút** (`M5`), với các cái nguyên lý hình thành những cái cây nến — **candle formation** á — thì
- `[24:32]` mình có thể dự đoán được cái xu hướng của cái cây nến tiếp theo nó như thế nào và từ đó thì mình có cái kế hoạch, lên được cái kế hoạch giao dịch.
- `[24:41]` Và đó là những cái kiến thức mình cũng **update** cho anh chị em mới trong khóa học **Trade For Living**. Thì cái thông tin khóa học
- `[24:49]` mình để dưới phần mô tả video. Anh chị em nào mà thích một cái giao dịch **scalping** hoặc giao dịch ở những cái **timeframe** lớn như thế này thì có thể tham
- `[24:57]` khảo và đăng ký tham gia. Rồi xin chào và hẹn gặp lại anh chị em ở những video tiếp theo.
