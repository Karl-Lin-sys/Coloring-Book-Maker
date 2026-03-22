import React, { useState, useEffect } from 'react';
import { getAI } from '../lib/gemini';
import { jsPDF } from 'jspdf';
import { Loader2, Download, Image as ImageIcon, Sparkles } from 'lucide-react';

declare global {
  interface Window {
    aistudio?: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

export function ColoringBookGenerator() {
  const [hasKey, setHasKey] = useState(false);
  const [isCheckingKey, setIsCheckingKey] = useState(true);
  const [childName, setChildName] = useState('');
  const [theme, setTheme] = useState('');
  const [imageSize, setImageSize] = useState('1K');
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const checkKey = async () => {
      try {
        if (window.aistudio?.hasSelectedApiKey) {
          const selected = await window.aistudio.hasSelectedApiKey();
          setHasKey(selected);
        } else {
          // If not in AI Studio environment, assume we have a key from env
          setHasKey(true);
        }
      } catch (e) {
        console.error("Error checking API key", e);
      } finally {
        setIsCheckingKey(false);
      }
    };
    checkKey();
  }, []);

  const handleSelectKey = async () => {
    try {
      if (window.aistudio?.openSelectKey) {
        await window.aistudio.openSelectKey();
        setHasKey(true);
      }
    } catch (e) {
      console.error("Error selecting API key", e);
      if (e instanceof Error && e.message.includes("Requested entity was not found.")) {
        setHasKey(false);
      }
    }
  };

  const generateImage = async (prompt: string): Promise<string> => {
    const ai = getAI();
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-image-preview',
        contents: {
          parts: [{ text: prompt }],
        },
        config: {
          imageConfig: {
            aspectRatio: "3:4",
            imageSize: imageSize
          }
        }
      });

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
      throw new Error("No image data found in response");
    } catch (e) {
      if (e instanceof Error && e.message.includes("Requested entity was not found.")) {
        setHasKey(false);
        throw new Error("API Key error. Please re-select your API key.");
      }
      throw e;
    }
  };

  const handleGenerate = async () => {
    if (!childName || !theme) {
      setError("Please enter both a child's name and a theme.");
      return;
    }

    setIsGenerating(true);
    setError(null);
    setGeneratedImages([]);
    setProgress(0);

    try {
      const images: string[] = [];
      
      // Generate Cover
      const coverPrompt = `A coloring book cover page with the title "${childName}'s ${theme} Coloring Book". Black and white, thick clean line art, simple, suitable for a young child to color. No shading, pure white background.`;
      const coverImage = await generateImage(coverPrompt);
      images.push(coverImage);
      setGeneratedImages([...images]);
      setProgress(1);

      // Generate 5 Pages
      for (let i = 1; i <= 5; i++) {
        const pagePrompt = `A coloring book page featuring ${theme}. Black and white, thick clean line art, simple, suitable for a young child to color. No shading, pure white background. Distinct scene ${i}.`;
        const pageImage = await generateImage(pagePrompt);
        images.push(pageImage);
        setGeneratedImages([...images]);
        setProgress(i + 1);
      }

    } catch (e) {
      console.error("Generation failed", e);
      setError(e instanceof Error ? e.message : "Failed to generate coloring book.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadPDF = () => {
    if (generatedImages.length === 0) return;

    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4"
    });

    generatedImages.forEach((imgData, index) => {
      if (index > 0) {
        doc.addPage();
      }
      // A4 size is 210x297mm
      doc.addImage(imgData, "PNG", 0, 0, 210, 297);
    });

    doc.save(`${childName.replace(/\s+/g, '_')}_Coloring_Book.pdf`);
  };

  if (isCheckingKey) {
    return <div className="flex items-center justify-center p-8"><Loader2 className="animate-spin text-indigo-600 w-8 h-8" /></div>;
  }

  if (!hasKey) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl shadow-sm border border-slate-100 max-w-md mx-auto mt-12">
        <Sparkles className="w-12 h-12 text-indigo-500 mb-4" />
        <h2 className="text-2xl font-bold text-slate-800 mb-2 text-center">API Key Required</h2>
        <p className="text-slate-600 text-center mb-6">
          To generate high-quality images with Nano Banana Pro, you need to select a paid Gemini API key.
        </p>
        <button
          onClick={handleSelectKey}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-6 rounded-xl transition-colors"
        >
          Select API Key
        </button>
        <p className="text-xs text-slate-400 mt-4 text-center">
          For billing details, see <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="underline hover:text-indigo-500">documentation</a>.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8 mb-8">
        <h1 className="text-3xl font-bold text-slate-800 mb-2">Magic Coloring Book Maker</h1>
        <p className="text-slate-500 mb-8">Create a custom 5-page coloring book for your child in minutes.</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Child's Name</label>
            <input
              type="text"
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
              placeholder="e.g. Emma"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              disabled={isGenerating}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Theme</label>
            <input
              type="text"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              placeholder="e.g. Space Dinosaurs"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              disabled={isGenerating}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Image Quality</label>
            <select
              value={imageSize}
              onChange={(e) => setImageSize(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all bg-white"
              disabled={isGenerating}
            >
              <option value="1K">1K (Fastest)</option>
              <option value="2K">2K (High Quality)</option>
              <option value="4K">4K (Ultra Quality)</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-xl border border-red-100 text-sm">
            {error}
          </div>
        )}

        <div className="flex justify-between items-center">
          <button
            onClick={handleGenerate}
            disabled={isGenerating || !childName || !theme}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-medium py-3 px-8 rounded-xl transition-colors flex items-center gap-2"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Generating ({progress}/6)...
              </>
            ) : (
              <>
                <ImageIcon className="w-5 h-5" />
                Generate Book
              </>
            )}
          </button>

          {generatedImages.length === 6 && !isGenerating && (
            <button
              onClick={handleDownloadPDF}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-3 px-8 rounded-xl transition-colors flex items-center gap-2"
            >
              <Download className="w-5 h-5" />
              Download PDF
            </button>
          )}
        </div>
      </div>

      {generatedImages.length > 0 && (
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-slate-800">Preview</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {generatedImages.map((img, idx) => (
              <div key={idx} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center">
                <span className="text-sm font-medium text-slate-500 mb-3">
                  {idx === 0 ? "Cover Page" : `Page ${idx}`}
                </span>
                <img src={img} alt={`Page ${idx}`} className="w-full h-auto rounded-lg border border-slate-200" />
              </div>
            ))}
            {isGenerating && progress < 6 && (
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 border-dashed flex flex-col items-center justify-center aspect-[3/4] min-h-[300px]">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-400 mb-2" />
                <span className="text-sm text-slate-500">Generating next page...</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
