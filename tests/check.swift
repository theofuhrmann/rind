import Cocoa
import WebKit
let app = NSApplication.shared
let config = WKWebViewConfiguration()
config.websiteDataStore = .nonPersistent()
let view = WKWebView(frame:NSRect(x:0,y:0,width:1280,height:940),configuration:config)
let path = URL(fileURLWithPath:FileManager.default.currentDirectoryPath).appendingPathComponent("web/index.html")
view.loadFileURL(path,allowingReadAccessTo:path.deletingLastPathComponent())
DispatchQueue.main.asyncAfter(deadline:.now()+2){
 view.evaluateJavaScript("document.body.innerText.slice(0,450)") { result,error in
 print(result ?? error as Any)
 view.takeSnapshot(with:nil) { image,error in
 if let image=image, let data=image.tiffRepresentation {
 try! NSBitmapImageRep(data:data)!.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:"/private/tmp/rind-screen.png"))
 }
 let js=try! String(contentsOfFile:"tests/check.js",encoding:.utf8)
 view.callAsyncJavaScript(js,arguments:[:],in:nil,in:.page){ res in
 print(res)
 switch res {case .success:exit(0);case .failure:exit(1)}
 }
 }
 }
}
DispatchQueue.main.asyncAfter(deadline:.now()+20){exit(2)}
app.run()
