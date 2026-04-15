import React, { forwardRef } from 'react';

interface LRBackViewProps {
  companyName: string;
}

export const LRBackView = forwardRef<HTMLDivElement, LRBackViewProps>(
  ({ companyName }, ref) => {
    const conditions = [
      'माल हमारे गोडाउन में व्यापारी की जोखिम पर रखा जाता है। गोडाउन से माल चोरी हो जाने व आग लग जाने पर नुकसानी की जवाबदारी माल मालिक की होगी।',
      'माल संबंधी किसी भी प्रकार के दावे 5 दिन में प्रस्तुम करने होंगे, इसके पश्चात् हम जवाबदार नहीं होंगे।',
      'रास्ते की जोखिम, अकस्मात आग, पानी, एक्सीडेंट, हड़ताल, लूट करौरा की जोखिम हमारी नहीं है, माल मालिक की रहेगी।',
      'तरल पदार्थ, काँच का सामान, फर्नीचर वदीगर टूटने फूटने की लीकेज होने वाली वस्तुओं की हमारी कोई जवाबदारी नहीं।',
      'सड़ने-गलने वाली चीजें फ्रूट, गुइ-शकर वगैरा खराब हो जाने की जवाबदारी हमारी नहीं।',
      'हमारी असमर्थता के किसी भी कारण से यानीट्रक फेल हो जाने से या कोई सरकारी दखलंदाजी से होने से माल वक्त परन पहुंचा व माल खराब हुआ तो हमारी जिम्मेदारी नहीं।',
      'ट्रक पहुँचने पर व्यापारी को दो घंटे के अंदर हुक खाली करा लेना चाहिए, अगर ज्यादा डिटेन किया तो डि-टेशन चार्ज 1 हजार रु. व्यापारी को देना होगा।',
      'हमारी सुहलियत से माल रवाना करेंगे।',
      'माल पहुँचाने पर 5 दिन के अन्दर व्यापारी माल नहीं छुड़ाएँगे तो तीन दिन बाद प्रति दाबिना पर 25 रु. रोज के हिसाब से गोडाउन भाड़ा व्यापारी को देना पड़ेगा।',
      'मालधी अपने माल का बीमा, फायर, एक्सीडेंट, गुमने वचोरी का खुद करावें। हम बीमा नहीं कराते हैं।',
      'ऐसा माल भेजने से जिससे कानून का अबंधन होता हो (रेशनिंग, स्टील व गैर कानूनी माल) तो पूर्ण दायित्व माल भेजने वाले का होगा। कम्पनी या एक पर कोई भी दायित्व नहीं होगा।',
      'रास्ते के समस्त माल से संबंधित टैक्सों की जिम्मेदारी माल मालिक को होगी।',
      'फूल ट्रक माल पहुँचने के 8 घंटे से ज्यादा समय से लोड करने, खाली करने पर हल्टिंग चार्ज माल मालिक को देना होगा।',
    ];

    return (
      <div
        ref={ref}
        className="bg-white text-black font-sans"
        style={{
          width: '148mm',
          minHeight: '105mm',
          fontSize: '7px',
          lineHeight: '1.3',
          padding: '4mm',
        }}
      >
        <div className="border-2 border-black h-full p-3">
          {/* Header */}
          <div className="text-center mb-4">
            <h1 
              className="font-black text-lg border-b-2 border-black inline-block px-8 py-1"
              style={{ letterSpacing: '2px' }}
            >
              कण्डीशन
            </h1>
            <p className="text-[8px] mt-1 text-gray-700">( हम नीचे लिखी शर्तों पर माल बुक करतें है )</p>
          </div>

          {/* Conditions List */}
          <div className="space-y-1.5">
            {conditions.map((condition, index) => (
              <div key={index} className="flex gap-2 text-[7px]">
                <span className="font-bold min-w-[16px]">{index + 1}.</span>
                <p className="flex-1 text-justify">{condition}</p>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="mt-4 pt-2 border-t border-gray-400 text-center">
            <p className="text-[8px] font-bold text-red-700">
              For {companyName}
            </p>
            <p className="text-[6px] text-gray-500 mt-1">
              उपरोक्त शर्तें मुझे मंजूर है। माल बुक करने से पहले शर्तें पढ़ लेवें।
            </p>
          </div>
        </div>
      </div>
    );
  }
);

LRBackView.displayName = 'LRBackView';
