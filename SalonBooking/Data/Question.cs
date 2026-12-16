using System;
using System.Collections.Generic;

namespace SalonBooking.Data;

public partial class Question
{
    public int IdQuestion { get; set; }

    public string TextQuestion { get; set; } = null!;

    public int StepOrder { get; set; }

    public virtual ICollection<Answer> Answers { get; set; } = new List<Answer>();
}
