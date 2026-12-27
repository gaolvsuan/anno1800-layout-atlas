using System;
using System.Drawing;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Diagnostics;
using System.Reflection;
using System.Threading.Tasks;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using System.Text;
using System.Security.Cryptography;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
[assembly:AssemblyTitle("纪元 1800 · 工会布局图册")]
[assembly:AssemblyProduct("纪元 1800 布局管理系统")]
[assembly:AssemblyDescription("工会布局、阶级需求和生产链图册 · 个人离线版")]
[assembly:AssemblyVersion("1.4.2.0")]
[assembly:AssemblyFileVersion("1.4.2.0")]
[assembly:AssemblyInformationalVersion("1.4.2")]

internal static class AtlasApp {
    internal const string Title="纪元 1800 · 工会布局图册";
    internal const string Origin="https://atlas.anno1800.invalid/";
    internal static readonly string DataRoot=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Anno1800Atlas");
    internal static readonly string ReviewRoot=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"验证","桌面试运行");
    internal static bool Review;
    internal static ZipArchive Bundle;
    internal sealed class GalleryImage {
        internal string Relative,Preview,Digest;
        internal int Size;
        internal MemoryStream ReadOriginal(){
            if(Review&&PreviewOnly)return null;
            var here=AppDomain.CurrentDomain.BaseDirectory;
            foreach(var dir in new[]{here,Path.Combine(here,"..")}){
                try{
                    // Relative is an immutable manifest entry, never a path from the request.
                    var path=Path.Combine(dir,Relative);
                    if(!File.Exists(path))continue;
                    using(var file=File.OpenRead(path)){
                        if(file.Length!=Size)continue;
                        var data=new MemoryStream(Size);
                        file.CopyTo(data);data.Position=0;
                        if(String.Equals(Hash(data),Digest,StringComparison.OrdinalIgnoreCase)){
                            data.Position=0;return data;
                        }
                        data.Dispose();
                    }
                }catch(IOException){}catch(UnauthorizedAccessException){}
            }
            return null;
        }
    }
    internal static bool PreviewOnly;
    internal static readonly Dictionary<string,GalleryImage> Gallery=new Dictionary<string,GalleryImage>(StringComparer.Ordinal);
    static void ReadGallery(){
        using(var reader=new StreamReader(Bundle.GetEntry("atlas/gallery.tsv").Open(),Encoding.UTF8)){
            string line;
            while((line=reader.ReadLine())!=null){
                var r=line.Split('\t');
                if(r.Length!=4||!r[0].StartsWith("布局/",StringComparison.Ordinal)||r[0].Contains("..")||r[0].Contains(":")||Bundle.GetEntry(r[3])==null)
                    throw new InvalidDataException("参考图清单无效。");
                Gallery.Add(r[0],new GalleryImage{Relative=r[0],Size=Int32.Parse(r[1]),Digest=r[2],Preview=r[3]});
            }
        }
    }
    internal static string NativePath;
    internal static Stream Resource(string id) {
        var src=Assembly.GetExecutingAssembly().GetManifestResourceStream(id);
        if (src==null) throw new IOException("缺少内置文件 "+id);
        return src;
    }
    static byte[] Read(string id) {
        using(var src=Resource(id)) using(var data=new MemoryStream()) {src.CopyTo(data);return data.ToArray();}
    }
    static Assembly Dependencies(object sender, ResolveEventArgs e) {
        string id=new AssemblyName(e.Name).Name;
        if(id=="Microsoft.Web.WebView2.Core"||id=="Microsoft.Web.WebView2.WinForms")
            return Assembly.Load(Read(id+".dll"));
        return null;
    }
    static string Hash(Stream stream) {
        using(var sha=SHA256.Create())return BitConverter.ToString(sha.ComputeHash(stream)).Replace("-","");
    }
    static string Loader(){
        // Only the native Microsoft loader needs a disk path. Give each signed binary a content-specific directory.
        const string id="WebView2Loader.dll";
        string dig; using(var src=Resource(id))dig=Hash(src);
        string dir=Path.Combine(Review?ReviewRoot:DataRoot,"Engine",dig.Substring(0,16));
        Directory.CreateDirectory(dir);
        string dest=Path.Combine(dir,id);
        if (!File.Exists(dest)) {
            var tmp=Path.Combine(dir,Guid.NewGuid().ToString("N")+".part");
            try {
                File.WriteAllBytes(tmp,Read(id));
                try{File.Move(tmp,dest);}catch(IOException){if(!File.Exists(dest))throw;}
            }finally{if(File.Exists(tmp))File.Delete(tmp);}
        }
        using(var src=File.OpenRead(dest))if(Hash(src)!=dig)throw new IOException("WebView2 加载组件未通过完整性检查。");
        return dir;
    }
    internal static void Fail(Exception ex) {
        Environment.ExitCode=1;
        if(Review){File.WriteAllText(Path.Combine(ReviewRoot,"核对.txt"),"FAILED\n"+ex.ToString());return;}
        MessageBox.Show("无法打开图册。请检查 Microsoft Edge WebView2 运行时和本机存储空间。\n\n"+ex.GetBaseException().Message,Title,MessageBoxButtons.OK,MessageBoxIcon.Error);
    }
    [STAThread] public static void Main(string[] args) {
        Review=args.Length==1&&args[0]=="--self-test";
        try {
            if(Review)Directory.CreateDirectory(ReviewRoot);
            AppDomain.CurrentDomain.AssemblyResolve+=Dependencies;
            Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
            NativePath=Loader();
            using(var stream=Resource("Atlas.zip"))
            using(Bundle=new ZipArchive(stream,ZipArchiveMode.Read,false,Encoding.UTF8)){
                ReadGallery();
                Run();
            }
        }catch(Exception ex){Fail(ex);}
    }
    [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.NoInlining)]
    static void Run(){
        CoreWebView2Environment.SetLoaderDllFolderPath(NativePath);
        Application.Run(new AtlasWindow(new Uri(Origin+"atlas/index.html"),null));
    }
}

internal sealed partial class AtlasWindow:Form {
    [DllImport("dwmapi.dll")]static extern int DwmSetWindowAttribute(IntPtr hwnd,int attribute,ref int value,int size);
    readonly WebView2 view;
    readonly Uri document;
    readonly bool primary;
    CoreWebView2Environment environment;
    readonly Label loading;
    readonly Color marine=Color.FromArgb(13,37,46);
    readonly List<string> errors=new List<string>();
    readonly HashSet<string> finished=new HashSet<string>();
    void Note(string line){
        if(AtlasApp.Review)File.AppendAllText(Path.Combine(AtlasApp.ReviewRoot,"流程.log"),line+"\n");
    }
    bool checkedOnce;
    internal AtlasWindow(Uri uri,CoreWebView2Environment env) {
        document=uri;environment=env;primary=env==null;
        Text=AtlasApp.Title;BackColor=marine;
        AutoScaleMode=AutoScaleMode.Dpi;
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        MinimumSize=new Size(900,620);
        StartPosition=FormStartPosition.CenterScreen;
        var screen=Screen.FromPoint(Cursor.Position).WorkingArea;
        Size=new Size(Math.Min(screen.Width-20,1550),Math.Min(screen.Height-20,996));
        if(primary)WindowState=FormWindowState.Maximized;
        if(AtlasApp.Review) {WindowState=FormWindowState.Normal;ClientSize=new Size(Math.Min(2160,screen.Width-20),Math.Min(1320,screen.Height-50));ShowInTaskbar=false;Opacity=0;}
        loading=new Label { Dock=DockStyle.Fill,TextAlign=ContentAlignment.MiddleCenter,Text="A N N O   1 8 0 0\n\n工 会 布 局 图 册",Font=new Font("Microsoft YaHei UI",19,FontStyle.Bold),ForeColor=Color.FromArgb(240,208,148),BackColor=marine };
        view=new WebView2{Dock=DockStyle.Fill,DefaultBackgroundColor=marine,AllowExternalDrop=true};
        Controls.Add(view);Controls.Add(loading);loading.BringToFront();
        Shown+=Start;
    }
    protected override void OnHandleCreated(EventArgs e){
        base.OnHandleCreated(e);
        try {int dark=1,ink=ColorTranslator.ToWin32(marine),gold=ColorTranslator.ToWin32(Color.FromArgb(242,218,177));
            DwmSetWindowAttribute(Handle,20,ref dark,4);DwmSetWindowAttribute(Handle,35,ref ink,4);DwmSetWindowAttribute(Handle,36,ref gold,4);
        }catch(EntryPointNotFoundException){}
    }
    async void Start(object sender,EventArgs ev){
        try {
            if(environment==null){
                var profile=Path.Combine(AtlasApp.Review?AtlasApp.ReviewRoot:AtlasApp.DataRoot,AtlasApp.Review?"ReviewProfile":"Profile");
                Note("Start "+DateTime.UtcNow.ToString("O")+" "+Screen.FromControl(this).WorkingArea+" DPI "+DeviceDpi);
                environment=await CoreWebView2Environment.CreateAsync(null,profile,null);
            }
            if(IsDisposed)return;
            await view.EnsureCoreWebView2Async(environment);
            if(IsDisposed)return;
            var core=view.CoreWebView2;
            core.Settings.AreDevToolsEnabled=false;
            core.Settings.AreDefaultContextMenusEnabled=false;
            core.Settings.IsStatusBarEnabled=false;
            core.Settings.IsPasswordAutosaveEnabled=false;
            core.Settings.IsGeneralAutofillEnabled=false;
            core.Settings.IsWebMessageEnabled=true;
            core.Settings.AreHostObjectsAllowed=false;
            core.Settings.IsBuiltInErrorPageEnabled=false;
            core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
            core.WebResourceRequested+=Provide;
            core.NavigationStarting+=(s,e)=>{ if (!Local(e.Uri))e.Cancel=true; };
            core.NewWindowRequested+=Popup;
            core.WebMessageReceived+=Export;
            core.PermissionRequested+=(s,e)=>e.State=CoreWebView2PermissionState.Deny;
            core.DocumentTitleChanged+=(s,e)=>{
                if(core.DocumentTitle.Length>0)Text=Uri.UnescapeDataString(core.DocumentTitle);
            };
            core.NavigationCompleted+=Loaded;
            core.Navigate(document.AbsoluteUri);
        }catch(Exception ex){if(!IsDisposed){AtlasApp.Fail(ex);Close();}}
    }
    static bool Local(string link){
        Uri uri;
        return Uri.TryCreate(link,UriKind.Absolute,out uri)&&uri.Scheme=="https"&&uri.IsDefaultPort&&uri.Host=="atlas.anno1800.invalid";
    }
    static string ContentType(string path){
        switch(Path.GetExtension(path).ToLowerInvariant()){
            case ".html":return "text/html; charset=utf-8";
            case ".js":return "application/javascript; charset=utf-8";
            case ".css":return "text/css; charset=utf-8";
            case ".png":return "image/png";
            case ".jpg":case ".jpeg":return "image/jpeg";
            case ".webp":return "image/webp";
            case ".svg":return "image/svg+xml";
            case ".gif":return "image/gif";
            case ".csv":return "text/csv; charset=utf-8";
            default:return "application/octet-stream";
        }
    }
    void Provide(object s,CoreWebView2WebResourceRequestedEventArgs e){
        string url=e.Request.Uri;
        if(url.StartsWith("blob:",StringComparison.Ordinal)||url.StartsWith("data:",StringComparison.Ordinal))return;
        try {
            if(Local(url)){
                string name=Uri.UnescapeDataString(new Uri(url).AbsolutePath).TrimStart('/');
                MemoryStream stream=null;AtlasApp.GalleryImage photo;
                string source="embedded";
                if(AtlasApp.Gallery.TryGetValue(name,out photo)){
                    stream=photo.ReadOriginal();
                    if(stream==null){name=photo.Preview;source="preview";}else source="original";
                }
                if(stream==null){
                    var entry=AtlasApp.Bundle.GetEntry(name);
                    if(entry!=null){
                        stream=new MemoryStream((int)entry.Length);
                        using(var data=entry.Open())data.CopyTo(stream);
                        stream.Position=0;
                    }
                }
                if(stream!=null){
                    string headers="Content-Type: "+ContentType(name)+"\r\nX-Atlas-Source: "+source+"\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nReferrer-Policy: no-referrer";
                    e.Response=environment.CreateWebResourceResponse(stream,200,"OK",headers);
                    return;
                }
                if(!url.EndsWith("favicon.ico"))errors.Add(url);
            }
        }catch(Exception ex){errors.Add(ex.Message);}
        e.Response=environment.CreateWebResourceResponse(null,404,"Not Found","Content-Type: text/plain");
    }
    void Popup(object sender,CoreWebView2NewWindowRequestedEventArgs e){
        e.Handled=true;Uri target;
        if(!Uri.TryCreate(e.Uri,UriKind.Absolute,out target))return;
        if(Local(e.Uri)){
            BeginInvoke((Action)(()=>{if(!IsDisposed)new AtlasWindow(target,environment).Show(this);}));
            return;
        }
        const string repo="/gaolvsuan/anno1800-layout-atlas/";
        bool project=target.Host=="github.com"&&target.IsDefaultPort&&target.UserInfo.Length==0&&
            (target.AbsolutePath==repo+"releases/latest"||target.AbsolutePath==repo+"issues"||target.AbsolutePath==repo+"issues/new");
        if(e.IsUserInitiated&&target.Scheme=="https"&&(project||target.Host=="www.anno-union.com"||target.Host=="anno1800.fandom.com"||target.Host=="anno1800.huijiwiki.com")){
            try{Process.Start(new ProcessStartInfo(target.AbsoluteUri){UseShellExecute=true});}catch(Exception ex){MessageBox.Show(this,ex.Message,AtlasApp.Title);}
        }
    }
    static readonly HashSet<string> Formats=new HashSet<string>(StringComparer.OrdinalIgnoreCase){".ad",".png",".jpg",".json",".csv"};
    string language="zh-CN";
    void Export(object sender,CoreWebView2WebMessageReceivedEventArgs e){
        if(!Local(e.Source))return;
        string msg;
        try{msg=e.TryGetWebMessageAsString();}catch{return;}
        if(msg!=null&&msg.StartsWith("stamp\n",StringComparison.Ordinal)&&e.Source.Split('#','?')[0]==AtlasApp.Origin+"atlas/index.html"){StampCommand(msg);return;}
        if(msg=="language\nen"||msg=="language\nzh-CN"||msg=="language\nzh-TW"){language=msg.Substring(9);return;}
        if(String.IsNullOrEmpty(msg)||!msg.StartsWith("save\n",StringComparison.Ordinal)||msg.Length>68*1024*1024)return;
        var parts=msg.Split(new[]{'\n'},3);
        if(parts.Length!=3||parts[1].Length>240||parts[1].IndexOfAny(Path.GetInvalidFileNameChars())>=0)return;
        var file=parts[1];var ext=Path.GetExtension(file).ToLowerInvariant();
        if(!Formats.Contains(ext))return;
        BeginInvoke((Action)(async ()=>{
            try {
                string dest;
                if(AtlasApp.Review){
                    dest=Path.Combine(AtlasApp.ReviewRoot,"测试导出"+ext);
                }else{
                    using(var picker=new SaveFileDialog()){
                        picker.Title=language=="en"?"Export · Anno 1800":language=="zh-TW"?"匯出 · 紀元 1800":"导出 · 纪元 1800";picker.FileName=file;
                        picker.DefaultExt=ext.Substring(1);
                        picker.Filter=ext.Substring(1).ToUpperInvariant()+(language=="en"?" file|*":language=="zh-TW"?" 檔案|*":" 文件|*")+ext;
                        if(picker.ShowDialog(this)!=DialogResult.OK)return;
                        dest=picker.FileName;
                        if(!String.Equals(Path.GetExtension(dest),ext,StringComparison.OrdinalIgnoreCase))
                            throw new InvalidDataException("请保留原文件扩展名 "+ext);
                    }
                }
                await Task.Run(()=>{
                    var content=Convert.FromBase64String(parts[2]);
                    var tmp=Path.Combine(Path.GetDirectoryName(dest),Guid.NewGuid().ToString("N")+".part");
                    try {
                        File.WriteAllBytes(tmp,content);
                        if(File.Exists(dest))File.Replace(tmp,dest,null);else File.Move(tmp,dest);
                    }finally{if(File.Exists(tmp))File.Delete(tmp);}
                });
                if(AtlasApp.Review){finished.Add(dest);Note("Saved "+file);}
                else if(!IsDisposed)view.CoreWebView2.PostWebMessageAsString("status 已保存 "+Path.GetFileName(dest));
            }catch(Exception ex){
                errors.Add(ex.Message);
                if(!AtlasApp.Review&&!IsDisposed)MessageBox.Show(this,ex.Message,language=="en"?"Export failed":language=="zh-TW"?"匯出失敗":"导出失败",MessageBoxButtons.OK,MessageBoxIcon.Warning);
            }
        }));
    }
    async void Loaded(object sender,CoreWebView2NavigationCompletedEventArgs e){
        if(IsDisposed)return;
        try {
            if(!e.IsSuccess)throw new IOException("无法载入离线内容 "+e.WebErrorStatus);
            loading.Hide();view.BringToFront();view.Focus();
            if(AtlasApp.Review&&primary&&!checkedOnce){checkedOnce=true;await Test();Close();}
        }catch(Exception ex){AtlasApp.Fail(ex);Close();}
    }
    async Task Shot(string name){
        await Task.Delay(550);
        using(var img=File.Create(Path.Combine(AtlasApp.ReviewRoot,name+".png"))){
            await view.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,img);
        }
    }
    async Task WaitFor(string condition){
        for(int i=0;i<80;i++){
            if(await view.CoreWebView2.ExecuteScriptAsync("!!("+condition+")")=="true")return;
            await Task.Delay(120);
        }
        throw new Exception("检查失败 "+condition+" "+string.Join(", ",errors));
    }
    async Task Test(){
        var core=view.CoreWebView2;
        await WaitFor("document.querySelectorAll('.portrait img').length===14 && Array.from(document.querySelectorAll('.portrait img')).every(i=>i.naturalWidth)");
        await WaitFor("Array.from(document.querySelectorAll('.painting')).every(i=>i.naturalWidth>500)&&CATALOG.nodes.length===335&&CATALOG.gallery.length==="+AtlasApp.Gallery.Count);
        await Shot("总览");
        await core.ExecuteScriptAsync("document.querySelector('nav [data-nav=reference]').click()");
        await WaitFor("BOOK.rows.length===5905 && Reference.brushes.length>=900 && document.querySelector('.av-plate img')?.naturalWidth>0");
        await core.ExecuteScriptAsync("document.querySelector('[data-detail=source]').click()");
        await WaitFor("document.querySelectorAll('#av-detail details').length>0");
        await core.ExecuteScriptAsync("document.querySelector('nav [data-act=blank]').click()");
        await WaitFor("document.querySelector('#ed-canvas')?.width>320 && document.querySelector('#ed-list img')?.naturalWidth>0");
        await core.ExecuteScriptAsync("document.querySelector('#dialog').close();document.querySelector('nav [data-nav=community]').click()");
        await WaitFor("document.querySelector('.ws-preview canvas')?.width>0 && document.querySelector('.ws-page a')?.hostname==='github.com'");
        await core.ExecuteScriptAsync("document.querySelector('nav [data-nav=home]').click()");
        await core.ExecuteScriptAsync("L10n.set('en')");
        await WaitFor("L10n.lang==='en'&&document.querySelector('.hero h1').textContent==='Trade Union Atlas'");
        await Shot("English");
        await core.ExecuteScriptAsync("L10n.set('zh-TW')");
        await WaitFor("L10n.lang==='zh-TW'&&document.querySelector('.hero h1').textContent.includes('圖冊')");
        await core.ExecuteScriptAsync("L10n.set('zh-CN')");
        await WaitFor("document.querySelector('.hero h1').textContent==='工会布局图册'");
        await core.ExecuteScriptAsync("document.querySelector('#home [data-go=\"1010262\"]').click()");
        await WaitFor("document.querySelector('#farm-boost')&&document.querySelector('#chart').width>20");
        await Shot("谷物");
        await core.ExecuteScriptAsync("document.querySelector('[data-act=export]').click();document.querySelector('#defaultJpg').click()");
        await WaitFor("document.querySelector('#defaultSheet canvas')?.width>=1440&&document.querySelector('#defaultSheet canvas').height>=1550");
        await Shot("按需图纸");
        await core.ExecuteScriptAsync("document.querySelector('[data-act=sheetScale]').click();document.querySelector('[data-act=sheetSave]').click()");
        for(int step=0;step<80&&!finished.Contains(Path.Combine(AtlasApp.ReviewRoot,"测试导出.jpg"));step++)await Task.Delay(120);
        if(!finished.Contains(Path.Combine(AtlasApp.ReviewRoot,"测试导出.jpg")))throw new Exception("默认图导出失败");
        await core.ExecuteScriptAsync("document.querySelector('#dialog').close()");
        await WaitFor("document.querySelector('#farm-boost').checked&&document.querySelector('#farm-fertilizer').checked&&document.querySelector('#inspector').innerText.includes('四叶风车')");
        foreach(string act in new[]{"ad","png","parts"}){
            await core.ExecuteScriptAsync("document.querySelector('[data-act=export]').click();document.querySelector('[data-act="+act+"]').click()");
            string path=Path.Combine(AtlasApp.ReviewRoot,"测试导出."+(act=="parts"?"csv":act));
            for(int i=0;i<80&&!finished.Contains(path);i++)await Task.Delay(120);
            if(!finished.Contains(path)||!File.Exists(path)||new FileInfo(path).Length<100)throw new Exception(act+" 导出失败 "+await core.ExecuteScriptAsync("document.querySelector('#toast').innerText")+" "+string.Join(" ",errors));
        }
        if(AtlasApp.Gallery.Count>0){
            await core.ExecuteScriptAsync("document.querySelector('nav [data-nav=local]').click();document.querySelector('[data-act=\"library:images\"]').click()");
            await WaitFor("document.querySelector('#album-results img')?.naturalWidth>0");
            await core.ExecuteScriptAsync("document.querySelector('[data-act=\"photo:0\"]').click()");
            await WaitFor("document.querySelector('#dialog img')?.naturalWidth>0&&document.querySelector('#photoInfo').textContent.includes('单击')");
            Note("Gallery "+await core.ExecuteScriptAsync("document.querySelector('#photoInfo').textContent"));
            AtlasApp.PreviewOnly=true;
            await core.ExecuteScriptAsync("document.querySelector('#dialog').close();document.querySelector('[data-act=\"photo:0\"]').click()");
            await WaitFor("document.querySelector('#dialog img')?.naturalWidth>0&&document.querySelector('#photoInfo').textContent.includes('内置预览')");
            await core.ExecuteScriptAsync("document.querySelector('#dialog').close();window.validated=0;for(const a of CATALOG.gallery){let img=new Image();img.src=a[3];img.decode().then(()=>window.validated++)}");
            await WaitFor("window.validated===CATALOG.gallery.length");
            AtlasApp.PreviewOnly=false;
        }
        Note(AtlasApp.Gallery.Count+" embedded previews decoded");
        await core.ExecuteScriptAsync("document.querySelector('nav [data-nav=tiers]').click()");
        await WaitFor("document.querySelectorAll('.people button').length===14");
        await core.ExecuteScriptAsync("document.querySelector('.people [data-act=\"tier:15000001\"]').click()");
        await WaitFor("document.querySelectorAll('.need').length===16 && !/市场|学校|教堂|酒吧|住宅方案/.test(document.querySelector('#other').innerText) && Atlas.tiers.flatMap(t=>t.needs).length===231");
        await Shot("阶级需求");
        for(int i=0;i<2;i++){
            await core.ExecuteScriptAsync("document.querySelectorAll('.compareLinks a')["+i+"].click()");
            for(int step=0;step<70&&OwnedForms.Length==0;step++)await Task.Delay(100);
            if(OwnedForms.Length==0)throw new Exception("未能从阶级需求打开对比窗口");
            var child=(AtlasWindow)OwnedForms[0];
            for(int step=0;step<60&&child.view.CoreWebView2==null;step++)await Task.Delay(100);
            await child.WaitFor("document.querySelector('#drawings')?.dataset.ready==='true'&&document.querySelector('#tier')?.options.length===15&&document.querySelector('#tier').value==='15000001'");
            await child.Shot(i==0?"工业排布":"农牧布局");
            errors.AddRange(child.errors);child.Close();await Task.Delay(150);
        }
        await core.ExecuteScriptAsync("document.querySelector('nav [data-nav=mine]').click();document.querySelector('[data-act=backup]').click()");
        for(int step=0;step<70&&!finished.Contains(Path.Combine(AtlasApp.ReviewRoot,"测试导出.json"));step++)await Task.Delay(100);
        if(finished.Count<5)throw new Exception("未能导出 JSON");
        await Shot("方案");
        await core.ExecuteScriptAsync("document.querySelector('nav [data-nav=atlas]').click();document.querySelector('[data-act=export]').click();document.querySelector('#dialog [data-act=stamp]').click()");
        await WaitFor("document.querySelector('#st-install')?.disabled===false");
        await Shot("安装图章");
        await core.ExecuteScriptAsync("document.querySelector('#st-install').click()");
        await WaitFor("document.querySelector('#st-check').textContent.includes('已安装图章')");
        string stem=await core.ExecuteScriptAsync("document.querySelector('#st-path').textContent");
        await core.ExecuteScriptAsync("document.querySelector('#st-install').click()");
        await WaitFor("document.querySelector('#st-install').disabled===false");
        if(stem==await core.ExecuteScriptAsync("document.querySelector('#st-path').textContent"))throw new Exception("同名图章冲突");
        await core.ExecuteScriptAsync("document.querySelector('#dialog [data-act=stamps]').click()");
        await WaitFor("document.querySelectorAll('#st-rows [data-read]').length>=2");
        await Shot("游戏图章");
        await core.ExecuteScriptAsync("document.querySelector('#st-rows [data-rename]').click();document.querySelector('#st-new-name').value='Test-'+Date.now();document.querySelector('#st-rename').click()");
        await WaitFor("document.querySelector('#st-rows')?.textContent.includes('Test-')");
        await core.ExecuteScriptAsync("document.querySelector('#st-rows [data-read]').click()");
        await WaitFor("document.querySelector('#album-results [data-go^=usr]') && !document.querySelector('#dialog').open");
        await core.ExecuteScriptAsync("document.querySelector('#album-results [data-go^=usr]').click();document.querySelector('[data-act=studio]').click()");
        await WaitFor("document.querySelector('#ed-canvas')?.width>320");
        await Shot("图章编辑");
        await core.ExecuteScriptAsync("document.querySelector('#dialog').close();document.querySelector('header [data-act=stamps]').click();document.querySelector('#dialog [data-act=batch]').click();document.querySelector('#batch-kind').value='工厂';document.querySelector('#batch-kind').dispatchEvent(new Event('change',{bubbles:true}));for(const el of [...document.querySelectorAll('#st-rows input')].slice(0,2))el.click();document.querySelector('#batch-run').click()");
        await WaitFor("document.querySelector('#batch-state')?.innerText.includes('2 / 2')");
        await Shot("批量安装");
        // Review mode routes all stamp writes to the isolated TestDocuments directory.
        await core.ExecuteScriptAsync("document.querySelector('#dialog').close(); document.querySelector('nav [data-nav=home]').click()");
        await WaitFor("document.querySelector('#jumpInput')");
        await core.ExecuteScriptAsync("(()=>{const f=document.querySelector('#jumpInput');f.value='1010330';f.dispatchEvent(new Event('input'));document.querySelector('#matches [data-go=\"1010330\"]').click()})()");
        await WaitFor("document.querySelector('[data-act=export]')");
        await core.ExecuteScriptAsync("document.querySelector('[data-act=export]').click();document.querySelector('#dialog [data-act=stamp]').click()");
        await WaitFor("!document.querySelector('#st-split').checked && !document.querySelector('[data-fragment]') && document.querySelector('#st-check').innerText.includes('整张导出') && !document.querySelector('#st-install').disabled");
        await Shot("整张导出");
        await core.ExecuteScriptAsync("document.querySelector('#st-install').click()");
        await WaitFor("document.querySelector('#st-check').textContent.includes('已安装图章') && !document.querySelector('#st-install').disabled");
        if((await core.ExecuteScriptAsync("document.querySelector('#st-path').textContent")).Contains("1-4 X"))throw new Exception("默认安装出现了分块");
        await core.ExecuteScriptAsync("document.querySelector('#st-split').click()");
        await WaitFor("document.querySelectorAll('[data-fragment]').length===4 && !document.querySelector('#st-install').disabled");
        await Shot("分块预览");
        await core.ExecuteScriptAsync("document.querySelector('#st-install').click()");
        await WaitFor("document.querySelector('#st-check').textContent.includes('4 / 4') && !document.querySelector('#st-install').disabled");
        await core.ExecuteScriptAsync("document.querySelector('#dialog [data-act=stamps]').click();document.querySelector('#dialog [data-act=batch]').click()");
        await WaitFor("!document.querySelector('#batch-split').checked && document.querySelector('#batch-limits').hidden");
        foreach(string id in new[]{"6006","1010330"}){
            string category=id=="6006"?"能源水利":"农田";
            await core.ExecuteScriptAsync("(()=>{const f=document.querySelector('#batch-kind');f.value='"+category+"';f.dispatchEvent(new Event('change',{bubbles:true}))})()");
            if(id=="6006")await WaitFor("document.querySelector('#st-rows').innerText.includes('水坝配套，不含坝体')");
            await core.ExecuteScriptAsync("document.querySelector('#st-rows input[data-object=\""+id+"\"]').click();document.querySelector('#batch-run').click()");
            await WaitFor("document.querySelector('#batch-state')?.innerText.includes('1 / 1')");
            await WaitFor("document.querySelector('#batch-state').innerText.includes('1 份图章') && !document.querySelector('#batch-split').disabled");
        }
        await core.ExecuteScriptAsync("document.querySelector('#batch-split').click()");
        await WaitFor("!document.querySelector('#batch-limits').hidden && !document.querySelector('#batch-area').disabled");
        await core.ExecuteScriptAsync("document.querySelector('#st-rows input[data-object=\"1010330\"]').click();document.querySelector('#batch-run').click()");
        await WaitFor("document.querySelector('#st-rows').innerText.includes('✓ × 4') && document.querySelector('#batch-state').innerText.includes('4 份图章')");
        await Shot("批量手动分块");
        Note("Whole layout by default and manual splits passed for single + batch installs");
        if(errors.Count>0)throw new Exception(string.Join(", ",errors));
        File.WriteAllText(Path.Combine(AtlasApp.ReviewRoot,"核对.txt"),"PASS\n"+environment.BrowserVersionString+"\n"+AtlasApp.Bundle.Entries.Count+" 份内置文件\n"+DateTime.UtcNow.ToString("O"));
    }
}
