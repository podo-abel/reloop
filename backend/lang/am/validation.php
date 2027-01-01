<?php

// Amharic form error messages. Only the rules Reloop uses are here.
// Any rule that is missing falls back to the English message.
return [

    'accepted' => ':attribute መቀበል አለብዎት።',
    'boolean' => ':attribute እውነት ወይም ሐሰት መሆን አለበት።',
    'confirmed' => 'የ:attribute ማረጋገጫው አይዛመድም።',
    'email' => ':attribute ትክክለኛ የኢሜይል አድራሻ መሆን አለበት።',
    'enum' => 'የተመረጠው :attribute ትክክል አይደለም።',
    'exists' => 'የተመረጠው :attribute ትክክል አይደለም።',
    'image' => ':attribute ምስል መሆን አለበት።',
    'mimes' => ':attribute የ:values ዓይነት ፋይል መሆን አለበት።',
    'in' => 'የተመረጠው :attribute ትክክል አይደለም።',
    'integer' => ':attribute ሙሉ ቁጥር መሆን አለበት።',
    'regex' => 'የ:attribute ቅርጸት ትክክል አይደለም።',
    'required' => ':attribute ያስፈልጋል።',
    'string' => ':attribute ጽሑፍ መሆን አለበት።',
    'unique' => 'ይህ :attribute አስቀድሞ ተመዝግቧል።',

    'max' => [
        'array' => ':attribute ከ:max በላይ መሆን የለበትም።',
        'file' => ':attribute ከ:max ኪሎባይት መብለጥ የለበትም።',
        'numeric' => ':attribute ከ:max መብለጥ የለበትም።',
        'string' => ':attribute ከ:max ቁምፊዎች መብለጥ የለበትም።',
    ],

    'min' => [
        'array' => 'ቢያንስ :min :attribute ያስፈልጋል።',
        'numeric' => ':attribute ቢያንስ :min መሆን አለበት።',
        'string' => ':attribute ቢያንስ :min ቁምፊዎች መሆን አለበት።',
    ],

    'password' => [
        'letters' => ':attribute ቢያንስ አንድ ፊደል መያዝ አለበት።',
        'mixed' => ':attribute ቢያንስ አንድ ትልቅ እና አንድ ትንሽ ፊደል መያዝ አለበት።',
        'numbers' => ':attribute ቢያንስ አንድ ቁጥር መያዝ አለበት።',
        'symbols' => ':attribute ቢያንስ አንድ ምልክት መያዝ አለበት።',
        'uncompromised' => 'ይህ :attribute በተሰረቀ መረጃ ውስጥ ታይቷል። እባክዎ ሌላ :attribute ይምረጡ።',
    ],

    // The names of the form fields, used inside the messages above.
    'attributes' => [
        'area' => 'ሰፈር',
        'category_id' => 'ምድብ',
        'city' => 'ከተማ',
        'condition' => 'ሁኔታ',
        'current_password' => 'አሁን ያለው የይለፍ ቃል',
        'description' => 'መግለጫ',
        'email' => 'ኢሜይል',
        'login' => 'ኢሜይል ወይም ስልክ ቁጥር',
        'name' => 'ስም',
        'password' => 'የይለፍ ቃል',
        'phone' => 'ስልክ ቁጥር',
        'photos' => 'ፎቶ',
        'photos.*' => 'ፎቶ',
        'price' => 'ዋጋ',
        'quantity' => 'ብዛት',
        'role' => 'ሚና',
        'terms' => 'ደንቦቹን',
        'title' => 'ርዕስ',
    ],

];
