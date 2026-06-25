export function detectCrisis(text) {
  const crisisKeywords = [
    "kill myself", "suicide", "want to die", "end my life", 
    "hurt myself", "cut myself", "harm myself", "kill someone", 
    "hurt someone"
  ];
  
  const lowerText = text.toLowerCase();
  for (const keyword of crisisKeywords) {
    if (lowerText.includes(keyword)) {
      return true;
    }
  }
  return false;
}

export const EMERGENCY_MESSAGE = `I am an AI and I cannot provide emergency help. Please know that you are not alone and help is available. 

If you are in immediate danger or experiencing a crisis, please reach out to:
- National Suicide Prevention Lifeline: Call or text 988 (in the US)
- Emergency Services: 911
- Crisis Text Line: Text HOME to 741741

Please seek help from a professional. Your life matters.`;
