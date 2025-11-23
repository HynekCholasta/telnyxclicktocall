import React, { useState } from 'react';
import { ChevronDown, ChevronUp, FileText } from 'lucide-react';

const CallScript: React.FC = () => {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
      <div 
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
            <FileText className="w-5 h-5 text-purple-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Olavita Skin Call Script</h3>
            <p className="text-sm text-gray-600">Click to {isExpanded ? 'collapse' : 'expand'}</p>
          </div>
        </div>
        {isExpanded ? (
          <ChevronUp className="w-5 h-5 text-gray-400" />
        ) : (
          <ChevronDown className="w-5 h-5 text-gray-400" />
        )}
      </div>

      {isExpanded && (
        <div className="px-4 pb-4">
          <div className="bg-gray-50 rounded-lg p-4 space-y-4">
            {/* Opening */}
            <div className="space-y-6">
              {/* Opening */}
              <div className="bg-purple-50 border-l-4 border-purple-500 p-5 rounded-xl shadow-sm">
                <h4 className="font-semibold text-purple-800 mb-3">Opening</h4>
                <div className="space-y-3 text-gray-700">
                  <p>
                    "Hi <span className="font-medium text-purple-600">[Name]</span>, this is <span className="font-medium text-purple-600">Kyra</span> from <span className="font-medium text-purple-600">Olavita Skin</span> — I saw you were looking at our <span className="font-medium text-purple-600">[Product Name]</span> earlier and didn't get a chance to finish your order?"
                  </p>
                  <p className="italic text-sm text-gray-600">(Let the person talk and acknowledge them)</p>
                  <p>
                    "I just wanted to see if you needed help completing the order. Many people get distracted during checkout, so I'm happy to walk you through it now over the phone for a one-time discount."
                  </p>
                </div>
              </div>

              {/* Response Paths */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-green-50 border-l-4 border-green-500 p-5 rounded-xl shadow-sm">
                  <h4 className="font-semibold text-green-800 mb-3">Wants to Buy</h4>
                  <ul className="list-disc list-inside space-y-2 text-gray-700">
                    <li>Pull up checkout link</li>
                    <li>Process the purchase</li>
                    <li className="font-medium text-green-600">Send a screenshot to Maverick in the group when processed</li>
                  </ul>
                </div>

                <div className="bg-blue-50 border-l-4 border-blue-500 p-5 rounded-xl shadow-sm">
                  <h4 className="font-semibold text-blue-800 mb-3">Has More Questions</h4>
                  <p className="text-gray-700">
                    Just talk and be natural, try to steer them towards a purchase.
                  </p>
                </div>
              </div>

              {/* Closing Loop */}
              <div className="bg-amber-50 border-l-4 border-amber-500 p-5 rounded-xl shadow-sm">
                <h4 className="font-semibold text-amber-800 mb-3">Closing Loop</h4>
                <p className="text-sm italic text-gray-600 mb-3">(After talking a little bit, go for the sale again)</p>
                <p className="text-gray-700 leading-relaxed">
                  "The <span className="font-medium text-amber-600">[Product Name]</span> is one of our best-sellers because it helps <span className="font-medium text-amber-600">[insert key benefit, e.g., "restore hydration and improve skin tone naturally"]</span>, and most customers notice results within a couple of weeks. If you'd like, I can help you finalize your order right now so it ships out today — or I can send you a quick link with free shipping to make it easy. What works best for you?"
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CallScript;