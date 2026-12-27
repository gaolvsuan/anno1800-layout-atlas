using System;
using System.IO;
using System.Text;
using System.Collections.Generic;
using System.Windows.Forms;
using System.Diagnostics;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;

// The JS client receives opaque list handles. Never accept an absolute path from it.
internal sealed partial class AtlasWindow {
    const int MaxStamp=6*1024*1024;
    readonly Dictionary<string,string> stampFiles=new Dictionary<string,string>();
    static readonly string[] StampRegions={"The Old World","The New World","The Arctic","Enbesa"};
    static string StampRoot(){
        if(AtlasApp.Review)return Path.Combine(AtlasApp.ReviewRoot,"TestDocuments","Anno 1800","stamps");
        string docs=Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments);
        if(String.IsNullOrEmpty(docs)||!Path.IsPathRooted(docs))throw new IOException("Documents");
        return Path.Combine(docs,"Anno 1800","stamps");
    }
    static string Leaf(string name){
        if(String.IsNullOrWhiteSpace(name)||name.Length>90||name.Trim()!=name||name.EndsWith(".")||name.IndexOfAny(Path.GetInvalidFileNameChars())>=0||
          System.Text.RegularExpressions.Regex.IsMatch(name,@"^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\.|$)",System.Text.RegularExpressions.RegexOptions.IgnoreCase))
            throw new IOException("Invalid file name");
        return name;
    }
    static bool Regular(string path){
        return (File.GetAttributes(path)&FileAttributes.ReparsePoint)==0;
    }
    static void ValidateStamp(byte[] file){
        if(file.Length<24||file.Length>MaxStamp||file[0]!=120||file[file.Length-12]!=120||
           BitConverter.ToUInt32(file,file.Length-4)>12582912)throw new InvalidDataException("Stamp");
    }
    static void CheckFolder(string folder){
        if(Directory.Exists(folder)&&!Regular(folder))throw new IOException("Linked directory");
    }
    static void CheckRoute(string folder){
        var dir=new DirectoryInfo(folder);
        for(int i=0;i<5&&dir!=null;i++,dir=dir.Parent){
            CheckFolder(dir.FullName);
            if(dir.Name=="Anno 1800")break;
        }
    }
    static string WriteNew(string folder,string name,byte[] content){
        Leaf(name);ValidateStamp(content);CheckRoute(folder);
        Directory.CreateDirectory(folder);CheckRoute(folder);
        string temp=Path.Combine(folder,"."+Guid.NewGuid().ToString("N")+".partial");
        try {
            using(var stream=new FileStream(temp,FileMode.CreateNew,FileAccess.Write,FileShare.None))stream.Write(content,0,content.Length);
            for(int i=1;i<=9999;i++){
                string path=Path.Combine(folder,name+(i==1?"":" ("+i+")"));
                if(File.Exists(path)||Directory.Exists(path))continue;
                try{File.Move(temp,path);return path;}
                catch(IOException){if(!File.Exists(path))throw;}
            }
            throw new IOException("Name already in use");
        }finally{if(File.Exists(temp))File.Delete(temp);}
    }
    string StampList(string root){
        stampFiles.Clear();var rows=new List<string>();
        foreach(string region in StampRegions){
            var baseDir=Path.Combine(root,region);
            if(!Directory.Exists(baseDir)||!Regular(baseDir))continue;
            var dirs=new List<string>{baseDir};dirs.AddRange(Directory.GetDirectories(baseDir));
            foreach(string dir in dirs){
                if(!Regular(dir))continue;
                foreach(string path in Directory.EnumerateFiles(dir)){
                    var fi=new FileInfo(path);
                    if(!Regular(path)||fi.Length<24||fi.Length>MaxStamp||fi.Name.StartsWith(".")||fi.Extension.Length!=0)continue;
                    string id=Guid.NewGuid().ToString("N");stampFiles.Add(id,path);
                    rows.Add(id+"\t"+region+"\t"+(dir==baseDir?"":new DirectoryInfo(dir).Name)+"\t"+fi.Name);
                    if(rows.Count>=5000)return String.Join("\n",rows);
                }
            }
        }
        return String.Join("\n",rows);
    }
    string ReadStamp(string id){
        string path;
        if(!stampFiles.TryGetValue(id,out path)||!Regular(path))throw new IOException("Stamp");
        CheckRoute(Path.GetDirectoryName(path));
        using(var f=File.OpenRead(path)){
            if(f.Length>MaxStamp)throw new IOException("Stamp");
            var bytes=new BinaryReader(f).ReadBytes((int)f.Length);
            ValidateStamp(bytes);return Convert.ToBase64String(bytes);
        }
    }
    void StampCommand(string msg){
        if(!primary||msg.Length>9*1024*1024)return;
        var fields=msg.Split('\n');
        if(fields.Length<3||fields[1].Length>24)return;
        BeginInvoke((Action)(async ()=>{
            string result="",status="ok";
            try {
                var root=StampRoot();CheckRoute(root);
                switch(fields[2]){
                case "list":result=StampList(root);break;
                case "read":result=ReadStamp(fields[3]);break;
                case "rename":{
                    var id=fields[3];ReadStamp(id);
                    var current=stampFiles[id];var next=Leaf(fields[4]);
                    if(Path.HasExtension(next))throw new IOException("Stamp names cannot include an extension");
                    var dest=Path.Combine(Path.GetDirectoryName(current),next);
                    if(current!=dest)File.Move(current,dest);
                    stampFiles[id]=dest;result=next;break;
                }
                case "open":
                    if(!Directory.Exists(root))throw new DirectoryNotFoundException();
                    if(!AtlasApp.Review)Process.Start(new ProcessStartInfo("explorer.exe","\""+root+"\""){UseShellExecute=false});break;
                case "install":
                case "save":
                    var region=fields[3];
                    if(Array.IndexOf(StampRegions,region)<0)throw new InvalidDataException("Region");
                    var folder=Path.Combine(root,region,Leaf(fields[4]));
                    var name=Leaf(fields[5]);
                    var content=Convert.FromBase64String(fields[6]);ValidateStamp(content);
                    if(fields[2]=="save"&&!AtlasApp.Review){
                        using(var pick=new FolderBrowserDialog()){
                            pick.Description=language=="en"?"Save a copy of this stamp":language=="zh-TW"?"選擇圖章備份資料夾":"选择图章另存文件夹";
                            if(pick.ShowDialog(this)!=DialogResult.OK){status="cancel";break;}
                            folder=pick.SelectedPath;
                        }
                    }
                    result=await Task.Run(()=>WriteNew(folder,name,content));
                    if(AtlasApp.Review)Note("Stamp "+result);
                    break;
                default:throw new InvalidOperationException();
                }
            }catch(Exception ex){status="error";result=ex.Message;Note("Stamp error "+ex);}
            if(!IsDisposed)view.CoreWebView2.PostWebMessageAsString("stamp\n"+fields[1]+"\n"+status+"\n"+result);
        }));
    }
}
