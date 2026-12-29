package com.jeffthomasiii.radiofolio.preview021;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.*;
import android.widget.Toast;
import android.widget.FrameLayout;
import java.io.*;

public final class MainActivity extends Activity {
    static final String HOME="https://appassets.androidplatform.net/Radiofolio/";
    static final int OPEN=10, SAVE=11;
    WebView web;
    ValueCallback<Uri[]> pending;
    final Files files=new Files();

    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        FrameLayout frame=new FrameLayout(this);
        frame.setBackgroundColor(0xff104b40);
        frame.setOnApplyWindowInsetsListener((v,i)->{
            v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),
                         i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());
            return i.consumeSystemWindowInsets();
        });
        web=new WebView(this);
        frame.addView(web);
        setContentView(frame);
        WebSettings settings=web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){
                String url=request.getUrl().toString();
                try{
                    if(HOME.equals(url)&&request.isForMainFrame()){
                        WebResourceResponse page=new WebResourceResponse("text/html","UTF-8",getAssets().open("index.html"));
                        page.setResponseHeaders(java.util.Collections.singletonMap("Content-Security-Policy",
                          "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; frame-src 'none'; base-uri 'none'; form-action 'none'"));
                        return page;
                    }
                }catch(IOException ignored){}
                return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,FileChooserParams params){
                if(pending!=null)return false;
                pending=callback;
                Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                for(String type:params.getAcceptTypes())if(type.startsWith("image/"))pick.setType("image/*");
                try{startActivityForResult(pick,OPEN);}
                catch(Exception ex){pending=null;callback.onReceiveValue(null);notice("No document picker available");}
                return true;
            }
        });
        web.addJavascriptInterface(files,"RadiofolioFiles");
        web.loadUrl(HOME);
    }

    void notice(String text){runOnUiThread(()->Toast.makeText(this,text,Toast.LENGTH_LONG).show());}
    // Stream chunks to a private cache file. Only the system picker selects a destination.
    public final class Files{
        File temp;
        OutputStream stream;
        String filename;
        boolean choosing;
        @JavascriptInterface public synchronized boolean start(String name){
            if(temp!=null||name==null||!name.matches("Radiofolio[-_a-zA-Z0-9]+[.](csv|radiofolio)"))return false;
            try{
                filename=name;
                temp=File.createTempFile("rf-",".part",getCacheDir());
                stream=new FileOutputStream(temp);
                return true;
            }catch(IOException e){clear();return false;}
        }
        @JavascriptInterface public synchronized boolean append(String chunk){
            if(stream==null||chunk.length()>65536||temp.length()>105000000)return false;
            try{stream.write(Base64.decode(chunk,Base64.NO_WRAP));return true;}
            catch(Exception e){return false;}
        }
        @JavascriptInterface public synchronized void cancel(){if(!choosing)clear();}
        @JavascriptInterface public synchronized void finish(){
            if(stream==null)return;
            try{stream.close();stream=null;}catch(IOException e){clear();notice("Could not prepare file");return;}
            choosing=true;
            Intent create=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
              .setType(filename.endsWith(".csv")?"text/csv":"application/octet-stream").putExtra(Intent.EXTRA_TITLE,filename);
            runOnUiThread(()->{
                try{startActivityForResult(create,SAVE);}
                catch(Exception ex){clear();notice("Unable to open save picker");}
            });
        }
        synchronized void clear(){
            if(stream!=null)try{stream.close();}catch(IOException ignored){}
            if(temp!=null)temp.delete();
            stream=null;temp=null;choosing=false;
        }
        synchronized void write(Uri destination){
            if(!choosing||temp==null){notice("Please export again");return;}
            try(InputStream in=new FileInputStream(temp); OutputStream out=getContentResolver().openOutputStream(destination,"w")){
                if(out==null)throw new IOException();
                byte[] block=new byte[65536];
                int n;
                while((n=in.read(block))!=-1)out.write(block,0,n);
                out.flush();
            }catch(Exception e){notice("Save failed. Please try again.");return;}
            finally{clear();}
            notice("File saved");
        }
    }
    @Override protected void onActivityResult(int request,int code,Intent data){
        super.onActivityResult(request,code,data);
        Uri uri=code==RESULT_OK&&data!=null?data.getData():null;
        final Uri selected=uri!=null&&"content".equals(uri.getScheme())?uri:null;
        if(request==OPEN&&pending!=null){
            ValueCallback<Uri[]> callback=pending;pending=null;
            callback.onReceiveValue(selected==null?null:new Uri[]{selected});
        }else if(request==SAVE){
            if(selected==null)files.clear();
            else new Thread(()->files.write(selected)).start();
        }
    }
    @Override public void onBackPressed(){
        web.evaluateJavascript("(function(){const d=document.querySelector('dialog[open]');if(d){d.close();return true}return false})()",v->{if(!"true".equals(v))moveTaskToBack(true);});
    }
    @Override protected void onDestroy(){
        if(pending!=null)pending.onReceiveValue(null);
        files.cancel();web.destroy();super.onDestroy();
    }
}
