//+------------------------------------------------------------------+
//|                                     MagicTrader_ICT_Bridge.mq5   |
//|        Magic Trader Academy — Local MT5 Live Data Bridge EA       |
//|   Streams M1 OHLC bars & live Bid/Ask ticks to 127.0.0.1:3456    |
//+------------------------------------------------------------------+
#property copyright "Magic Trader Academy"
#property version   "1.00"
#property strict

input string InpServerUrl     = "http://127.0.0.1:3456/api/market/mt5/ingest"; // Web App Endpoint
input string InpBridgeToken   = "__BRIDGE_TOKEN__";                              // Bridge Token (tu web app)
input string InpSymbolUS100   = "__SYM_US100__";                                 // Ma US100 tren MT5 (Exness: USTECm / The5ers: NAS100)
input string InpSymbolSP500   = "__SYM_SP500__";                                 // Ma SP500 tren MT5 (Exness: US500m / The5ers: SPX500)
input string InpSymbolXAUUSD  = "__SYM_XAUUSD__";                                // Ma Vang tren MT5 (Exness: XAUUSDm / The5ers: XAUUSD)
input int    InpBackfillBars  = 600;                                             // So nen M1 nap lan dau
input int    InpIntervalSec   = 2;                                               // Chu ky day du lieu (giay)

bool g_backfilled = false;
datetime g_lastPush = 0;

string EscapeJson(const string src)
{
   string out = src;
   StringReplace(out, "\\", "\\\\");
   StringReplace(out, "\"", "\\\"");
   return out;
}

string ResolveSymbol(const string preferred, const string fallbackList)
{
   if(StringLen(preferred) > 0 && SymbolSelect(preferred, true))
      return preferred;

   string candidates[];
   int count = StringSplit(fallbackList, ',', candidates);
   for(int i = 0; i < count; i++)
   {
      string sym = candidates[i];
      StringTrimLeft(sym);
      StringTrimRight(sym);
      if(StringLen(sym) > 0 && SymbolSelect(sym, true))
         return sym;
   }
   return preferred;
}

long EstimateBrokerUtcOffsetSec()
{
   long diff = (long)(TimeTradeServer() - TimeGMT());
   // Clamp to valid timezone window (-12h .. +14h), rounded to 15 minutes
   if(diff < -43200 || diff > 50400)
      return 0;
   return (long)(MathRound((double)diff / 900.0) * 900.0);
}

string BuildSymbolPayload(const string sym, const string canonical, const int barsToFetch, const long offsetSec)
{
   if(StringLen(sym) == 0 || !SymbolSelect(sym, true))
      return "";

   MqlRates rates[];
   ArraySetAsSeries(rates, false); // oldest -> newest
   int copied = CopyRates(sym, PERIOD_M1, 0, barsToFetch, rates);
   double bid = SymbolInfoDouble(sym, SYMBOL_BID);
   double ask = SymbolInfoDouble(sym, SYMBOL_ASK);
   double point = SymbolInfoDouble(sym, SYMBOL_POINT);
   int digits = (int)SymbolInfoInteger(sym, SYMBOL_DIGITS);
   double spreadPts = (ask > 0 && bid > 0) ? (ask - bid) : 0.0;

   if(copied <= 0 && bid <= 0)
      return "";

   string json = "\"" + EscapeJson(sym) + "\":{";
   json += "\"canonical\":\"" + EscapeJson(canonical) + "\",";
   json += "\"bid\":" + DoubleToString(bid, digits) + ",";
   json += "\"ask\":" + DoubleToString(ask, digits) + ",";
   json += "\"spread\":" + DoubleToString(spreadPts, digits) + ",";
   json += "\"bars\":[";

   for(int i = 0; i < copied; i++)
   {
      long utcTime = (long)rates[i].time - offsetSec;
      if(i > 0) json += ",";
      json += "{\"time\":" + IntegerToString(utcTime) +
              ",\"open\":" + DoubleToString(rates[i].open, digits) +
              ",\"high\":" + DoubleToString(rates[i].high, digits) +
              ",\"low\":" + DoubleToString(rates[i].low, digits) +
              ",\"close\":" + DoubleToString(rates[i].close, digits) +
              ",\"volume\":" + IntegerToString((long)rates[i].tick_volume) + "}";
   }
   json += "]}";
   return json;
}

void PushMarketSnapshot()
{
   string symNas = ResolveSymbol(InpSymbolUS100, "USTECm,USTEC,NAS100,NAS100.cash,US100,US100.cash,NDX100");
   string symSpx = ResolveSymbol(InpSymbolSP500, "US500m,US500,SPX500,US500.cash,SP500");
   string symXau = ResolveSymbol(InpSymbolXAUUSD, "XAUUSDm,XAUUSD,GOLD");

   int fetchCount = g_backfilled ? 6 : MathMax(60, MathMin(1500, InpBackfillBars));
   long offsetSec = EstimateBrokerUtcOffsetSec();

   string bodySymbols = "";
   string s1 = BuildSymbolPayload(symNas, "US100", fetchCount, offsetSec);
   string s2 = BuildSymbolPayload(symSpx, "SP500", fetchCount, offsetSec);
   string s3 = BuildSymbolPayload(symXau, "XAUUSD", fetchCount, offsetSec);

   string parts[3];
   parts[0] = s1; parts[1] = s2; parts[2] = s3;
   for(int i = 0; i < 3; i++)
   {
      if(StringLen(parts[i]) == 0) continue;
      if(StringLen(bodySymbols) > 0) bodySymbols += ",";
      bodySymbols += parts[i];
   }

   if(StringLen(bodySymbols) == 0)
      return;

   string broker = AccountInfoString(ACCOUNT_COMPANY);
   string server = AccountInfoString(ACCOUNT_SERVER);
   string json = "{\"broker\":\"" + EscapeJson(broker) +
                 "\",\"server\":\"" + EscapeJson(server) +
                 "\",\"symbols\":{" + bodySymbols + "}}";

   char post[];
   char result[];
   string resHeaders;
   int len = StringToCharArray(json, post, 0, WHOLE_ARRAY, CP_UTF8);
   if(len > 0) ArrayResize(post, len - 1); // Strip trailing NUL terminator

   string headers = "Content-Type: application/json\r\nX-Bridge-Token: " + InpBridgeToken + "\r\n";
   ResetLastError();
   int code = WebRequest("POST", InpServerUrl, headers, 4000, post, result, resHeaders);
   if(code == 200)
   {
      g_backfilled = true;
      g_lastPush = TimeLocal();
   }
   else if(code == -1)
   {
      int err = GetLastError();
      PrintFormat("[MagicTrader Bridge] WebRequest loi %d. Hay them http://127.0.0.1:3456 vao Tools -> Options -> Expert Advisors -> Allow WebRequest!", err);
   }
   else
   {
      PrintFormat("[MagicTrader Bridge] Server tra ve HTTP %d: %s", code, CharArrayToString(result, 0, WHOLE_ARRAY, CP_UTF8));
   }
}

int OnInit()
{
   int sec = MathMax(1, InpIntervalSec);
   EventSetTimer(sec);
   g_backfilled = false;
   Print("[MagicTrader Bridge] Khoi dong thanh cong. URL=", InpServerUrl);
   PushMarketSnapshot();
   return(INIT_SUCCEEDED);
}

void OnDeinit(const int reason)
{
   EventKillTimer();
}

void OnTimer()
{
   PushMarketSnapshot();
}

void OnTick()
{
   // Push nhanh khi co tick moi cach nhau >= 2s
   if(TimeLocal() - g_lastPush >= MathMax(1, InpIntervalSec))
      PushMarketSnapshot();
}
//+------------------------------------------------------------------+
