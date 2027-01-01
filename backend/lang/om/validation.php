<?php

// Afaan Oromo form error messages. Only the rules Reloop uses are here.
// Any rule that is missing falls back to the English message.
return [

    'accepted' => ':attribute fudhachuu qabda.',
    'boolean' => ':attribute dhugaa ykn soba ta\'uu qaba.',
    'confirmed' => 'Mirkaneessi :attribute wal hin simu.',
    'email' => ':attribute teessoo imeelii sirrii ta\'uu qaba.',
    'enum' => ':attribute filatame sirrii miti.',
    'exists' => ':attribute filatame sirrii miti.',
    'image' => ':attribute suuraa ta\'uu qaba.',
    'mimes' => ':attribute faayilii gosa :values ta\'uu qaba.',
    'in' => ':attribute filatame sirrii miti.',
    'integer' => ':attribute lakkoofsa guutuu ta\'uu qaba.',
    'regex' => 'Bifni :attribute sirrii miti.',
    'required' => ':attribute barbaachisaa dha.',
    'string' => ':attribute barreeffama ta\'uu qaba.',
    'unique' => ':attribute kun duraan galmaa\'eera.',

    'max' => [
        'array' => ':attribute :max caalaa ta\'uu hin qabu.',
        'file' => ':attribute kilobaayitii :max caalaa ta\'uu hin qabu.',
        'numeric' => ':attribute :max caalaa ta\'uu hin qabu.',
        'string' => ':attribute qubee :max caalaa ta\'uu hin qabu.',
    ],

    'min' => [
        'array' => 'Yoo xiqqaate :attribute :min barbaachisa.',
        'numeric' => ':attribute yoo xiqqaate :min ta\'uu qaba.',
        'string' => ':attribute yoo xiqqaate qubee :min ta\'uu qaba.',
    ],

    'password' => [
        'letters' => ':attribute yoo xiqqaate qubee tokko qabaachuu qaba.',
        'mixed' => ':attribute yoo xiqqaate qubee guddaa tokkoo fi xiqqaa tokko qabaachuu qaba.',
        'numbers' => ':attribute yoo xiqqaate lakkoofsa tokko qabaachuu qaba.',
        'symbols' => ':attribute yoo xiqqaate mallattoo tokko qabaachuu qaba.',
        'uncompromised' => ':attribute kun odeeffannoo hatame keessatti mul\'ateera. Mee :attribute biraa filadhu.',
    ],

    // The names of the form fields, used inside the messages above.
    'attributes' => [
        'area' => 'Naannoo',
        'category_id' => 'Gosa',
        'city' => 'Magaalaa',
        'condition' => 'Haala',
        'current_password' => 'Jecha icciitii ammaa',
        'description' => 'Ibsa',
        'email' => 'Imeelii',
        'login' => 'Imeelii ykn lakkoofsa bilbilaa',
        'name' => 'Maqaa',
        'password' => 'Jecha icciitii',
        'phone' => 'Lakkoofsa bilbilaa',
        'photos' => 'Suuraa',
        'photos.*' => 'Suuraa',
        'price' => 'Gatii',
        'quantity' => 'Baay\'ina',
        'role' => 'Gahee',
        'terms' => 'Seera',
        'title' => 'Mata duree',
    ],

];
