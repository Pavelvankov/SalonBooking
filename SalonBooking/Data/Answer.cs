using System;
using System.Collections.Generic;

namespace SalonBooking.Data;

public partial class Answer
{
    public int IdAnswer { get; set; }

    public int IdQuestion { get; set; }

    public string TextAnswer { get; set; } = null!;

    public virtual ICollection<AnswerService> AnswerServices { get; set; } = new List<AnswerService>();

    public virtual Question IdQuestionNavigation { get; set; } = null!;
}
