[
    {
        "id": 100,
        "priority": 1,
        "condition": {
            "domains": ["www.amazon.co.jp"],
            "regexFilter": "/s\\?(.*&)?k=",
            "resourceTypes": ["main_frame"]
        },
        "action": {
            "type": "redirect",
            "redirect": {
                "transform": {
                    "queryTransform": {
                        "addOrReplaceParams": [
                            {
                                "key": "rh",
                                "value": "p_6:AN1VRQENFRJN5"
                            }
                        ]
                    }
                }
            }
        }
    },
    {
        "id": 101,
        "priority": 2,
        "condition": {
            "domains": ["www.amazon.co.jp"],
            "regexFilter": "/s\\?(.*&)?i=bazaar",
            "resourceTypes": ["main_frame"]
        },
        "action": {
            "type": "allow"
        }
    }
]
