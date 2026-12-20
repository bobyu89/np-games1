# Bundle verified public files only. Do not glob the development tree.
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$folder = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../../handoff')).Path
$preview = Join-Path $folder 'preview'
$manifest = '歸航記-07-SHA256.txt'
$target = Join-Path $folder '歸航記-07-離線試玩與影片.zip'
$working = Join-Path $folder ('.lantern-'+[guid]::NewGuid().ToString('N')+'.zip')
$items = [ordered]@{}
foreach ($line in Get-Content -LiteralPath (Join-Path $preview $manifest) -Encoding utf8) {
    if ($line -notmatch '^([0-9a-f]{64})  (歸航記-[^/\\:]+\.(html|jpg|mp4))$') {
        throw "Unexpected manifest name $line"
    }
    $items.Add($Matches[2],$Matches[1])
}
if ($items.Count -ne 14) { throw 'Incomplete manifest' }
$items.Add($manifest,(Get-FileHash -LiteralPath (Join-Path $preview $manifest) -Algorithm SHA256).Hash)
$fullFilm = Join-Path $preview '歸航記-07-第一島手機全程.mp4'
$seconds = & ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 $fullFilm
if ($LASTEXITCODE -ne 0) { throw 'Unable to read movie duration' }
$duration = [TimeSpan]::FromSeconds([Math]::Round([double]::Parse($seconds, [Globalization.CultureInfo]::InvariantCulture)))
$desktopGuide = @"
歸航記　霧港公會
第一章　伊塔洛斯　鐘聲之前

解壓縮整個資料夾後，開啟「歸航記-07-觀映室.html」。使用支援 JavaScript 的瀏覽器即可，不需要網路。影片、遊戲和圖冊請放在同一層，檔名保留原樣。

想先看演出
精華約 2 分鐘。全程約 $($duration.Minutes) 分 $($duration.Seconds) 秒，可切換高畫質並按人物、場景選段。全程保留遊戲原音。巡診每座島選一位病人。船伴可看十二座島的造型和動作。對照同時播放早期和修訂後的圖冊。

想用手機慢慢看
觀映室本身也有 79 幕實機劇照。按「看劇照」後可點圖放大，左右滑動翻頁。單獨帶走這個 HTML 就能看劇照，試玩和播放影片請保留相鄰檔案。若瀏覽器無法直接播放本機影片，會先顯示劇照。這時也可以直接用裝置的影片播放器開啟 MP4。

想親自玩
打開「歸航記-07-隨身巡診.html」或「歸航記-霧港公會.html」。
從「開始試玩」翻開古書。照顧林秋、簡晴、莫桐，每次完成後都選「寫進手記」。風雨裡的獨眼蛾會帶你走完第一島。回港時等幾秒，看看船燈上多了什麼。
想自行選題，從首頁打開「自由巡診」。十二島各四位病人。第一島可完成章末試煉和收集船伴，其餘島嶼的船伴動作可在圖鑑中預覽。
進度留在使用的瀏覽器。兩個本機檔案或不同裝置可能各自存檔。建議同一輪使用同一個檔案。虛構病例供情境練習，請以正式教學材料為準。

想看原畫
燈火圖冊可放大畫面，用人物簿選人，再按「看病人回答」。船伴圖鑑可以連播。畫面校樣可左右拖動查看前後差別。兩張 JPG 都能單獨放大，「三次巡診」的九幕截自全程影片，右下方的三個時間依序是問診、交班和夜談。「群島人物簿」收錄十二座島的四十八位病人。
"@
$utf8 = [Text.Encoding]::UTF8
$readme = '先讀我.txt'
$zip = [IO.Compression.ZipFile]::Open($working,[IO.Compression.ZipArchiveMode]::Create,$utf8)
try {
    $guide = $zip.CreateEntry($readme)
    $writer = [IO.StreamWriter]::new($guide.Open(),$utf8)
    try { $writer.Write($desktopGuide) } finally { $writer.Dispose() }
    foreach ($fileName in $items.Keys) {
        $source = Join-Path $preview $fileName
        $method = if ($fileName -like '*.html') { [IO.Compression.CompressionLevel]::Fastest } else { [IO.Compression.CompressionLevel]::NoCompression }
        $null = [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$source,$fileName,$method)
    }
} finally { $zip.Dispose() }
$check = [IO.Compression.ZipFile]::Open($working,[IO.Compression.ZipArchiveMode]::Read,$utf8)
try {
    if ($check.Entries.Count -ne ($items.Count+1)) { throw 'Missing files' }
    foreach ($fileName in $items.Keys) {
        $stream = $check.GetEntry($fileName).Open()
        try { $hash = (Get-FileHash -InputStream $stream -Algorithm SHA256).Hash }
        finally { $stream.Dispose() }
        if ($hash -ne $items[$fileName]) { throw "Hash mismatch in $fileName" }
    }
    $reader = [IO.StreamReader]::new($check.GetEntry($readme).Open(),$utf8)
    try { if ($reader.ReadToEnd() -ne $desktopGuide) { throw 'Wrong guide text' } }
    finally { $reader.Dispose() }
} finally { $check.Dispose() }
[IO.File]::Move($working,$target,$true)
Get-FileHash -LiteralPath $target -Algorithm SHA256
Get-Item -LiteralPath $target | Select-Object FullName,Length
