
import React, { useState, useRef, useCallback } from 'react';
import { transformToResumePhoto } from './services/gemini';
import { AppState, ProcessingResult } from './types';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(AppState.IDLE);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessingResult | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [quality, setQuality] = useState<"standard" | "pro">("standard");
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage("Please select a valid image file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setPreviewUrl(base64);
      setResult(null);
      setState(AppState.IDLE);
    };
    reader.readAsDataURL(file);
  };

  const handleTransform = async () => {
    if (!previewUrl) return;

    setState(AppState.PROCESSING);
    setErrorMessage(null);

    try {
      // If choosing PRO quality, we might need to check for API key selection (simulated here as per guidelines)
      if (quality === "pro") {
        const hasKey = await (window as any).aistudio?.hasSelectedApiKey?.();
        if (!hasKey) {
          await (window as any).aistudio?.openSelectKey?.();
          // After returning from dialog, we proceed. Guidelines suggest assuming success.
        }
      }

      const mimeType = previewUrl.split(';')[0].split(':')[1];
      const transformed = await transformToResumePhoto(previewUrl, mimeType, quality);
      
      setResult({
        originalUrl: previewUrl,
        transformedUrl: transformed,
        timestamp: Date.now()
      });
      setState(AppState.COMPLETED);
    } catch (error: any) {
      console.error(error);
      setErrorMessage(error.message || "An error occurred during processing. Please try again.");
      setState(AppState.ERROR);
    }
  };

  const reset = () => {
    setState(AppState.IDLE);
    setResult(null);
    setPreviewUrl(null);
    setErrorMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const downloadImage = () => {
    if (!result) return;
    const link = document.createElement('a');
    link.href = result.transformedUrl;
    link.download = `resume_photo_${result.timestamp}.png`;
    link.click();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center">
              <i className="fa-solid fa-camera-retro text-white text-xl"></i>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-800">AI Resume Studio</h1>
          </div>
          <div className="hidden sm:block text-sm text-slate-500 font-medium">
            Professional portraits in seconds
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-8 md:pt-12">
        <div className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-4">
            Transform Your Selfie into a <span className="text-indigo-600">Pro Resume Photo</span>
          </h2>
          <p className="text-slate-600 max-w-2xl mx-auto text-lg">
            No need for expensive studio sessions. Upload any clear photo of yourself and our AI will handle the lighting, background, and professional attire.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Controls Area */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <i className="fa-solid fa-sliders text-indigo-500"></i> Settings
              </h3>
              
              <div className="space-y-4">
                {/* Quality Toggle */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Processing Quality</label>
                  <div className="flex p-1 bg-slate-100 rounded-lg">
                    <button 
                      onClick={() => setQuality('standard')}
                      className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${quality === 'standard' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                      Standard (Fast)
                    </button>
                    <button 
                      onClick={() => setQuality('pro')}
                      className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${quality === 'pro' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                      Pro (High-Res)
                    </button>
                  </div>
                </div>

                {/* Upload Button */}
                {!previewUrl ? (
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-300 rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50 transition-all group"
                  >
                    <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-3 group-hover:bg-indigo-100 transition-colors">
                      <i className="fa-solid fa-cloud-arrow-up text-slate-400 group-hover:text-indigo-500"></i>
                    </div>
                    <span className="text-sm font-medium text-slate-600">Click to upload photo</span>
                    <span className="text-xs text-slate-400 mt-1">PNG, JPG up to 10MB</span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <button 
                      onClick={handleTransform}
                      disabled={state === AppState.PROCESSING}
                      className="w-full bg-indigo-600 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {state === AppState.PROCESSING ? (
                        <>
                          <i className="fa-solid fa-circle-notch animate-spin"></i>
                          Processing...
                        </>
                      ) : (
                        <>
                          <i className="fa-solid fa-wand-magic-sparkles"></i>
                          Generate Portrait
                        </>
                      )}
                    </button>
                    <button 
                      onClick={reset}
                      disabled={state === AppState.PROCESSING}
                      className="w-full bg-white text-slate-600 border border-slate-200 font-medium py-3 px-4 rounded-xl hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
                    >
                      <i className="fa-solid fa-rotate-right"></i>
                      Choose Different Photo
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Tips Section */}
            <div className="bg-indigo-50 p-6 rounded-2xl border border-indigo-100">
              <h4 className="text-sm font-bold text-indigo-900 mb-3 flex items-center gap-2">
                <i className="fa-solid fa-lightbulb"></i> Best Results Tips
              </h4>
              <ul className="text-xs text-indigo-800 space-y-2">
                <li className="flex gap-2">
                  <i className="fa-solid fa-check mt-0.5"></i>
                  <span>Use a photo with good front-facing lighting.</span>
                </li>
                <li className="flex gap-2">
                  <i className="fa-solid fa-check mt-0.5"></i>
                  <span>Look directly at the camera.</span>
                </li>
                <li className="flex gap-2">
                  <i className="fa-solid fa-check mt-0.5"></i>
                  <span>Avoid busy backgrounds or other people in frame.</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Preview/Result Area */}
          <div className="lg:col-span-8">
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden min-h-[500px] flex flex-col">
              
              {/* Toolbar */}
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Canvas</span>
                {result && (
                   <button 
                    onClick={downloadImage}
                    className="text-sm bg-white border border-slate-200 px-3 py-1.5 rounded-lg font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 shadow-sm transition-all"
                   >
                     <i className="fa-solid fa-download"></i> Download
                   </button>
                )}
              </div>

              {/* Display Logic */}
              <div className="flex-1 p-6 flex items-center justify-center bg-slate-100/30">
                {!previewUrl && !result && (
                  <div className="text-center py-20 opacity-40">
                    <i className="fa-solid fa-image text-8xl text-slate-300 mb-6 block"></i>
                    <p className="text-slate-400 font-medium italic">No photo selected yet</p>
                  </div>
                )}

                {previewUrl && !result && state !== AppState.PROCESSING && (
                  <div className="relative group max-w-md w-full animate-in fade-in zoom-in duration-300">
                    <img 
                      src={previewUrl} 
                      alt="Preview" 
                      className="rounded-2xl shadow-2xl w-full h-auto object-cover aspect-[3/4] border-4 border-white"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex items-center justify-center">
                      <p className="text-white font-bold">Ready for transformation</p>
                    </div>
                  </div>
                )}

                {state === AppState.PROCESSING && (
                  <div className="text-center space-y-6 max-w-xs">
                    <div className="relative mx-auto w-32 h-32">
                      <div className="absolute inset-0 border-4 border-indigo-100 rounded-full"></div>
                      <div className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <i className="fa-solid fa-bolt text-indigo-600 text-3xl animate-pulse"></i>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-xl font-bold text-slate-800">Magical AI at work...</h4>
                      <p className="text-sm text-slate-500">
                        Analyzing features, adjusting lighting, and preparing your studio background. This takes about 10-15 seconds.
                      </p>
                    </div>
                  </div>
                )}

                {result && state === AppState.COMPLETED && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl animate-in slide-in-from-bottom-4 duration-500">
                    <div className="space-y-3">
                      <label className="text-xs font-bold text-slate-400 uppercase">Original</label>
                      <img 
                        src={result.originalUrl} 
                        alt="Original" 
                        className="rounded-xl shadow-lg w-full aspect-[3/4] object-cover opacity-60 grayscale-[50%]"
                      />
                    </div>
                    <div className="space-y-3 relative">
                      <label className="text-xs font-bold text-indigo-500 uppercase">Studio Version</label>
                      <div className="relative group">
                        <img 
                          src={result.transformedUrl} 
                          alt="Transformed" 
                          className="rounded-xl shadow-2xl w-full aspect-[3/4] object-cover border-4 border-white ring-8 ring-indigo-50"
                        />
                        <div className="absolute top-4 right-4">
                          <span className="bg-indigo-600 text-white text-[10px] font-black px-2 py-1 rounded-md uppercase shadow-lg">AI Enhanced</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {state === AppState.ERROR && (
                  <div className="bg-red-50 p-8 rounded-2xl border border-red-100 text-center max-w-md">
                    <i className="fa-solid fa-triangle-exclamation text-4xl text-red-500 mb-4"></i>
                    <h4 className="text-lg font-bold text-red-900 mb-2">Something went wrong</h4>
                    <p className="text-red-700 text-sm mb-6">{errorMessage}</p>
                    <button 
                      onClick={handleTransform}
                      className="bg-red-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-red-700 transition-colors"
                    >
                      Try Again
                    </button>
                  </div>
                )}
              </div>

              {/* Bottom Footer Info */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 text-xs text-slate-400 flex items-center gap-2">
                <i className="fa-solid fa-shield-halved"></i>
                <span>Your photos are processed securely. We don't store your original images permanently.</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept="image/*" 
        className="hidden" 
      />

      {/* Persistent Call to Action for Mobile */}
      {previewUrl && !result && state !== AppState.PROCESSING && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/80 backdrop-blur-md border-t border-slate-200 lg:hidden flex gap-3">
          <button 
            onClick={handleTransform}
            className="flex-1 bg-indigo-600 text-white font-bold py-4 rounded-xl shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
          >
             <i className="fa-solid fa-wand-magic-sparkles"></i> Transform Now
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
